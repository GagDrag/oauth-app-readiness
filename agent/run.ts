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

export const GENERIC_ERROR = 'Something went wrong while writing this guide. Try again in a few minutes.';

/** An error whose message is fit to show users, with what the run had spent when it failed (for the daily cap). */
export class RunError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly cost_usd = 0,
  ) {
    super(message);
  }
}

/** err as a RunError that also counts `spent`; any other error becomes the generic, retryable one. */
export const withCost = (err: unknown, spent: number) =>
  err instanceof RunError ? new RunError(err.message, err.retryable, err.cost_usd + spent) : new RunError(GENERIC_ERROR, true, spent);

/**
 * Researches an app, writes its guide and sends every step to sink (spec section 6).
 * On failure it sends one error event, then rethrows.
 */
export async function runGuide(query: string, sink: Sink, deps: Deps): Promise<Guide> {
  const t0 = deps.now();
  const seconds = () => Math.round((deps.now() - t0) / 100) / 10;
  let spent = 0; // USD of the calls that finished, so a failed run still reports what it cost
  try {
    const n = normalise(query);
    if ('error' in n) throw new RunError(n.error, false);
    const status = composioStatus(n.toolkit);
    await sink({ type: 'started', query, slug: n.slug, app: n.app });
    await sink({ type: 'composio', status, toolkit: n.toolkit });

    const r = await research({ query, app: n.app, toolkit: n.toolkit, toolkitPageUrl: toolkitPageUrl(n.toolkit) }, sink, deps);
    spent = r.costUsd;
    const w = await writeDraft({ app: n.app, composio_status: status, claims: r.claims, notFound: r.notFound }, deps);
    const cost = (spent += w.costUsd);
    const today = new Date(deps.now()).toISOString().slice(0, 10);
    let guide: Guide;
    try {
      guide = assemble(w.draft, r.claims, r.notFound, { ...n, today, model: MODELS.research, cost_usd: cost, seconds: seconds(), official_domains: r.domains });
    } catch (err) {
      deps.log('assembled guide failed validation', { error: err instanceof Error ? err.message : String(err) });
      throw new RunError('The guide could not be written this time. Try again in a few minutes.', true);
    }
    await sink({ type: 'guide', guide });

    const v = await verifyGuide(guide, Object.fromEntries(r.pages), sink, deps);
    const run = { ...v.guide.meta.run, cost_usd: cost + v.cost_usd, seconds: seconds() };
    const verified: Guide = { ...v.guide, meta: { ...v.guide.meta, run } };
    await sink({ type: 'done', slug: n.slug, cost_usd: run.cost_usd, seconds: run.seconds, verified: verifiedShare(verified) });
    return verified;
  } catch (err) {
    const e = withCost(err, spent);
    deps.log('runGuide failed', { error: err instanceof Error ? err.message : String(err), cost_usd: e.cost_usd });
    await sink({ type: 'error', message: e.message, retryable: e.retryable });
    throw e;
  }
}
