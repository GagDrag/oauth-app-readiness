// TEMPORARY (CPU measurement): the steps behind POST /api/_measure, kept free of Workers types so Node tests can run them.
import { assemble } from '../agent/assemble';
import { MODELS } from '../agent/config';
import { research, toolkitPageUrl, type ResearchClaim, type NotFound } from '../agent/research';
import { runGuide, type Deps } from '../agent/run';
import { verifyGuide } from '../agent/verify';
import { writeDraft } from '../agent/write';
import { composioStatus } from '../shared/composio';
import { Guide } from '../shared/guide';
import { normalise } from '../shared/slug';

export const MAX_BODY = 2 * 1024 * 1024;

type Emit = (line: unknown) => void | Promise<void>;
type PostedResearch = { claims: ResearchClaim[]; notFound: NotFound[]; domains: string[]; pages: Record<string, string>; costUsd: number };

/**
 * One measured step. Every run event is one line; the last line is the step's result or { error }.
 * full: runGuide as the generate route runs it (no Turnstile, D1 or limits). research, write, verify: one step each,
 * fed by the previous step's last line, which the client posts back.
 */
export async function measureStep(body: unknown, deps: Deps, emit: Emit): Promise<void> {
  const t0 = deps.now();
  const seconds = () => (deps.now() - t0) / 1000;
  try {
    const b = (body ?? {}) as { mode?: unknown; app?: unknown; research?: PostedResearch; guide?: unknown; pages?: Record<string, string> };
    if (b.mode === 'verify') {
      const v = await verifyGuide(Guide.parse(b.guide), b.pages ?? {}, emit, deps);
      return void (await emit({ guide: v.guide, cost_usd: v.cost_usd, seconds: seconds() }));
    }
    if (typeof b.app !== 'string') throw new Error('app must be a string');
    if (b.mode === 'full') {
      let done: { cost_usd: number; seconds: number } | undefined;
      await runGuide(b.app, (e) => ((done = e.type === 'done' ? e : done), emit(e)), deps);
      return void (await emit({ done: true, cost_usd: done!.cost_usd, seconds: done!.seconds }));
    }
    const n = normalise(b.app);
    if ('error' in n) throw new Error(n.error);
    if (b.mode === 'research') {
      const r = await research({ query: n.app, app: n.app, toolkit: n.toolkit, toolkitPageUrl: toolkitPageUrl(n.toolkit) }, emit, deps);
      return void (await emit({ research: { ...r, pages: Object.fromEntries(r.pages) }, cost_usd: r.costUsd, seconds: seconds() }));
    }
    if (b.mode === 'write') {
      const r = b.research;
      if (!r || !Array.isArray(r.claims) || !Array.isArray(r.notFound)) throw new Error('research must be the research step result');
      const w = await writeDraft({ app: n.app, composio_status: composioStatus(n.toolkit), claims: r.claims, notFound: r.notFound }, deps);
      const today = new Date(deps.now()).toISOString().slice(0, 10);
      const info = { ...n, today, model: MODELS.research, cost_usd: (r.costUsd ?? 0) + w.costUsd, seconds: seconds(), official_domains: r.domains ?? [] };
      return void (await emit({ guide: assemble(w.draft, r.claims, r.notFound, info), cost_usd: w.costUsd, seconds: seconds() }));
    }
    throw new Error('mode must be full, research, write or verify');
  } catch (err) {
    await emit({ error: err instanceof Error ? err.message : String(err) });
  }
}


/** The JSON body, undefined when it is not JSON (measureStep then answers with an error line), or null when it is over 2 MB. */
export async function readBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return null;
  const raw = await request.text();
  if (raw.length > MAX_BODY) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
