// The agent function (ADR 0011): runs one guide for the Worker and streams its events back.
// The Worker has already checked Turnstile, the limits and the reserve; this side trusts only the shared secret.
import { runGuide, type Deps, type Sink } from '../agent/run';
import { checked } from '../eval/harness';
import type { RunEvent } from '../shared/events';
import type { Guide } from '../shared/guide';
import { readCapped, sameSecret, SECRET_HEADER, SETTLE_PATH } from '../shared/internal';
import { normalise } from '../shared/slug';
import { RESERVE_USD } from '../worker/limits';
import { sseStream } from './sse';

export type FnEnv = { RUN_SECRET?: string; WORKER_URL?: string };
export type FnDeps = {
  run: (query: string, sink: Sink) => Promise<Guide>;
  fetch: typeof fetch;
  waitUntil: (promise: Promise<unknown>) => void; // keeps the run alive after the client goes away
  log: (message: string, data?: unknown) => void;
};

const MAX_BODY = 4096; // { run_id, query }: the query is at most 100 characters
const RUN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SAVE_FAILED: RunEvent = { type: 'error', message: 'The guide could not be saved. Try again in a minute.', retryable: true };

/** The real run: runGuide with the Anthropic client. */
export const runWith = (deps: Deps) => (query: string, sink: Sink) => runGuide(query, sink, deps);

export async function handle(request: Request, env: FnEnv, deps: FnDeps): Promise<Response> {
  const { RUN_SECRET: secret, WORKER_URL: worker } = env;
  if (request.method !== 'POST' || !secret || !worker || !sameSecret(request.headers.get(SECRET_HEADER), secret)) {
    return new Response('Not found.', { status: 404 });
  }
  const raw = await readCapped(request, MAX_BODY);
  if (raw === null) return new Response('Body too large.', { status: 413 });
  let body: { run_id?: unknown; query?: unknown };
  try {
    body = JSON.parse(raw) ?? {};
  } catch {
    body = {};
  }
  const n = normalise(typeof body.query === 'string' ? body.query : '');
  const runId = body.run_id;
  if ('error' in n || typeof runId !== 'string' || !RUN_ID.test(runId)) return new Response('Bad request.', { status: 400 });

  // Only the Worker URL from the environment, never one from the request.
  const settle = async (status: 'done' | 'failed', costUsd: number, guide = '') => {
    const res = await deps.fetch(new URL(SETTLE_PATH, worker), {
      method: 'POST',
      headers: { [SECRET_HEADER]: secret, 'x-run-id': runId, 'x-run-slug': n.slug, 'x-run-status': status, 'x-run-cost': String(costUsd), 'content-type': 'application/json' },
      body: guide,
      redirect: 'manual', // a redirect would forward the secret header to another host; a 3xx counts as a failure
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`settle answered ${res.status}`);
  };

  const sse = sseStream();
  let last: RunEvent | undefined; // done or error: sent only after the Worker has the result
  const sink: Sink = (event) => (event.type === 'done' || event.type === 'error' ? void (last = event) : sse.send(event));

  const work = (async () => {
    let guide: Guide;
    try {
      guide = await deps.run(n.app, sink);
    } catch (err) {
      // runGuide's RunError carries what the failed run spent and whether a retry can help (false after a refusal).
      const { cost_usd, retryable } = err as { cost_usd?: unknown; retryable?: unknown };
      await settle('failed', typeof cost_usd === 'number' ? cost_usd : RESERVE_USD).catch((e) => deps.log('settle failed', String(e)));
      const retry = retryable !== false;
      sse.send(last?.type === 'error' ? last : { type: 'error', message: retry ? 'The run failed. Try again in a minute.' : 'This guide could not be written.', retryable: retry });
      return;
    }
    const cost = guide.meta.run.cost_usd;
    let json: string;
    try {
      json = JSON.stringify(checked(guide, n.slug));
    } catch (err) {
      deps.log('guide failed the checks', String(err));
      await settle('failed', cost).catch((e) => deps.log('settle failed', String(e)));
      return sse.send(SAVE_FAILED);
    }
    try {
      await settle('done', cost, json);
      sse.send(last?.type === 'done' ? last : SAVE_FAILED);
    } catch (err) {
      deps.log('settle failed', String(err)); // the run stays running; the lost-run rule fails it after 10 minutes
      sse.send(SAVE_FAILED);
    }
  })().finally(() => sse.close());
  deps.waitUntil(work);
  return new Response(sse.readable, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}
