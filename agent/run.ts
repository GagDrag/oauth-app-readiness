import type Anthropic from '@anthropic-ai/sdk';
import { composioStatus } from '../shared/composio';
import type { RunEvent } from '../shared/events';
import { verifiedShare, type Guide } from '../shared/guide';
import { normalise } from '../shared/slug';
import { assemble } from './assemble';
import { MODELS } from './config';
import { research, toolkitPageUrl } from './research';
import { verifyGuide } from './verify';
import { writeDraft } from './write';

export type Sink = (event: RunEvent) => void | Promise<void>;

export type Deps = {
  anthropic: Anthropic;
  fetch: typeof fetch;
  now: () => number;
  log: (message: string, data?: unknown) => void;
};

/** An error whose message is fit to show users. Any other error is shown as a generic failure. */
export class RunError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

/**
 * Researches an app, writes its guide and sends every step to sink (spec section 6).
 * On failure it sends one error event, then rethrows.
 */
export async function runGuide(query: string, sink: Sink, deps: Deps): Promise<Guide> {
  const t0 = deps.now();
  const seconds = () => Math.round((deps.now() - t0) / 100) / 10;
  try {
    const n = normalise(query);
    if ('error' in n) throw new RunError(n.error, false);
    const status = composioStatus(n.toolkit);
    await sink({ type: 'started', query, slug: n.slug, app: n.app });
    await sink({ type: 'composio', status, toolkit: n.toolkit });

    const r = await research({ query, app: n.app, toolkit: n.toolkit, toolkitPageUrl: toolkitPageUrl(n.toolkit) }, sink, deps);
    const w = await writeDraft({ app: n.app, composio_status: status, claims: r.claims, notFound: r.notFound }, deps);
    const cost = r.costUsd + w.costUsd;
    const today = new Date(deps.now()).toISOString().slice(0, 10);
    let guide: Guide;
    try {
      guide = assemble(w.draft, r.claims, r.notFound, { ...n, today, model: MODELS.research, cost_usd: cost, seconds: seconds() });
    } catch (err) {
      deps.log('assembled guide failed validation', { error: err instanceof Error ? err.message : String(err) });
      throw new RunError('The guide could not be written this time. Try again in a few minutes.', true);
    }
    // shortcut: the official-domain list has no field in the guide schema yet, so it goes to the live view and the log.
    deps.log('official domains', { slug: n.slug, domains: r.domains });
    if (r.domains.length) await sink({ type: 'progress', text: `Treated as official: ${r.domains.join(', ')}` });
    await sink({ type: 'guide', guide });

    const verified = await verifyGuide(guide, Object.fromEntries(r.pages), sink, deps);
    await sink({ type: 'done', slug: n.slug, cost_usd: cost, seconds: seconds(), verified: verifiedShare(verified) });
    return verified;
  } catch (err) {
    deps.log('runGuide failed', { error: err instanceof Error ? err.message : String(err) });
    await sink({
      type: 'error',
      message: err instanceof RunError ? err.message : 'Something went wrong while writing this guide. Try again in a few minutes.',
      retryable: err instanceof RunError ? err.retryable : true,
    });
    throw err;
  }
}
