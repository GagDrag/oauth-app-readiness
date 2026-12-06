import { SECRET_HEADER, SETTLE_PATH } from '../shared/internal';
import { normalise, runQuery, type Normalised } from '../shared/slug';
import { FAIL_GUIDE_SQL, INDEX_SQL, LOST_RUNS_SQL, RELEASE_RUN_SQL, RESERVE_GUIDE_SQL, RESERVE_RUN_SQL, reserveBinds } from './index-sql';
import { capUsd, decide, RESERVE_USD, type Decision, type DecideInput } from './limits';
import { measure } from './measure';
import { settle } from './settle';
import { verifyTurnstile } from './turnstile';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const get = request.method === 'GET';

    if (get && pathname === '/api/status') return status(env);
    if (get && pathname === '/api/guides') return listGuides(env);
    const guide = pathname.match(/^\/api\/guides\/([a-z0-9_]+)$/);
    if (get && guide) return getGuide(env, guide[1]);
    if (request.method === 'POST' && pathname === '/api/generate') return generate(request, env);
    if (request.method === 'POST' && pathname === SETTLE_PATH) return settle(request, env);
    if (request.method === 'POST' && pathname === '/api/_measure') return measure(request, env, (n, ipHash) => start(env, n, ipHash, canRun(env))); // TEMPORARY (CPU measurement): no Turnstile
    return json({ error: 'Not found.' }, 404);
  },
} satisfies ExportedHandler<Env>;

async function getGuide(env: Env, slug: string): Promise<Response> {
  const row = await env.guides_db.prepare("SELECT json FROM guides WHERE slug = ? AND status = 'ready'").bind(slug).first<{ json: string }>();
  if (!row) return json({ error: 'There is no guide for that app yet.' }, 404);
  return new Response(row.json, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

async function listGuides(env: Env): Promise<Response> {
  const { results } = await env.guides_db
    .prepare(INDEX_SQL)
    .all<{ slug: string; app: string; badge: string; difficulty: string; composio_status: string; n: number; m: number; checked_on: string }>();
  return json(results.map(({ n, m, ...row }) => ({ ...row, verified: { n, m } })));
}

const MESSAGES = {
  paused: 'Live generation is paused for today because the daily budget is used up. Every guide in the library still works.',
  ip_limited: 'You have generated 10 new guides today. Try again tomorrow, or browse the library.',
  running: 'This guide is being written right now. It will open here when it is ready.',
  turnstile: 'The bot check did not pass. Reload the page and try again.',
  not_configured: 'Live generation is not switched on yet. Every guide in the library still works.',
  unavailable: 'Live generation could not start just now. Try again in a minute. Every guide in the library still works.',
};

const today = (now: number) => new Date(now).toISOString().slice(0, 10);
// Generation needs the bot check, the IP salt and the agent function (ADR 0011); without them it stays off and cached guides still load.
type Live = Env & { IP_SALT: string; RUN_FN_URL: string; RUN_SECRET: string };
const canRun = (env: Env): env is Live => Boolean(env.IP_SALT && env.RUN_FN_URL && env.RUN_SECRET); // all the measure route needs
const configured = (env: Env): env is Live & { TURNSTILE_SECRET: string } => Boolean(env.TURNSTILE_SECRET && canRun(env));

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function spentToday(env: Env, day: string): Promise<number> {
  const row = await env.guides_db.prepare('SELECT coalesce(sum(cost_usd), 0) AS usd FROM runs WHERE day = ?').bind(day).first<{ usd: number }>();
  return row?.usd ?? 0;
}

async function status(env: Env): Promise<Response> {
  const base = { ok: true, turnstile_site_key: env.TURNSTILE_SITE_KEY };
  if (!configured(env)) return json({ ...base, generation: 'paused', reason: MESSAGES.not_configured });
  const paused = (await spentToday(env, today(Date.now()))) + RESERVE_USD > capUsd(env.DAILY_SPEND_CAP_USD);
  return json({ ...base, generation: paused ? 'paused' : 'open', reason: paused ? MESSAGES.paused : '' });
}

type App = Exclude<Normalised, { error: string }>;

const refuse = (error: keyof typeof MESSAGES | 'bad_query', message: string, status: number, extra = {}) => json({ error, message, ...extra }, status);

/** The checks of spec section 7 after Turnstile, as one decision. */
async function check(env: Env, slug: string, ipHash: string, now: number): Promise<Decision> {
  const db = env.guides_db;
  const day = today(now);
  const [guide, running, ipRuns, spent] = await db.batch([
    db.prepare('SELECT badge, status, updated_at FROM guides WHERE slug = ?').bind(slug),
    db.prepare("SELECT started_at FROM runs WHERE slug = ? AND status = 'running' ORDER BY started_at DESC LIMIT 1").bind(slug),
    db.prepare('SELECT count(*) AS n FROM runs WHERE day = ? AND ip_hash = ?').bind(day, ipHash),
    db.prepare('SELECT coalesce(sum(cost_usd), 0) AS usd FROM runs WHERE day = ?').bind(day),
  ]);
  return decide({
    cachedGuide: (guide.results[0] as DecideInput['cachedGuide']) ?? null,
    runningRow: (running.results[0] as DecideInput['runningRow']) ?? null,
    runsTodayForIp: (ipRuns.results[0] as { n: number }).n,
    spentTodayUsd: (spent.results[0] as { usd: number }).usd,
    capUsd: capUsd(env.DAILY_SPEND_CAP_USD),
    reserveUsd: RESERVE_USD,
    now,
  });
}

async function generate(request: Request, env: Env): Promise<Response> {
  const body = await request.json<{ query?: unknown; turnstile?: unknown }>().catch(() => ({ query: undefined, turnstile: undefined }));
  const n = normalise(typeof body.query === 'string' ? body.query : '');
  if ('error' in n) return refuse('bad_query', n.error, 400);

  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  const live = configured(env);
  if (live && !(await verifyTurnstile(body.turnstile, env.TURNSTILE_SECRET, ip))) return refuse('turnstile', MESSAGES.turnstile, 403);
  return start(env, n, live ? await sha256(ip + env.IP_SALT) : '', live);
}

/** Checks the limits, reserves the run and hands it to the agent function. The measure route calls it with a fresh ipHash. */
async function start(env: Env, n: App, ipHash: string, live: boolean): Promise<Response> {
  const now = Date.now();
  const refusal = (decision: Decision) => {
    if (decision === 'cached') return json({ slug: n.slug, cached: true });
    if (!live) return refuse('not_configured', MESSAGES.not_configured, 503);
    if (decision === 'running') return refuse('running', MESSAGES.running, 409, { slug: n.slug });
    if (decision === 'ip_limited') return refuse('ip_limited', MESSAGES.ip_limited, 429);
    if (decision === 'paused') return refuse('paused', MESSAGES.paused, 503);
  };
  const early = refusal(await check(env, n.slug, ipHash, now));
  if (early || !live || !canRun(env)) return early ?? refuse('not_configured', MESSAGES.not_configured, 503);

  // Reserve before calling the model. The insert re-checks every limit, so parallel requests cannot pass them together.
  const db = env.guides_db;
  const runId = crypto.randomUUID();
  const b = reserveBinds({ runId, slug: n.slug, ipHash, cap: capUsd(env.DAILY_SPEND_CAP_USD), now });
  const [, reserved] = await db.batch([
    db.prepare(LOST_RUNS_SQL).bind(...b.lost),
    db.prepare(RESERVE_RUN_SQL).bind(...b.run),
    db.prepare(RESERVE_GUIDE_SQL).bind(...b.guide),
  ]);
  if (!reserved.meta.changes) return refusal(await check(env, n.slug, ipHash, Date.now())) ?? refuse('paused', MESSAGES.paused, 503);
  return proxy(env, runId, n);
}

/**
 * Starts the run on the agent function and pipes its event stream to the browser as it comes, never parsed, so the Worker
 * stays under the 10 ms CPU limit. The function saves the result through POST /api/_internal/settle before it sends done.
 */
async function proxy(env: Live, runId: string, n: App): Promise<Response> {
  // Never the raw query: the toolkit slug or the app name normalises to the same slug, and nothing else the user typed reaches the model.
  const headersDue = new AbortController();
  const timer = setTimeout(() => headersDue.abort(), 15_000); // cleared once headers arrive, so the stream itself has no limit
  const res = await fetch(env.RUN_FN_URL, {
    method: 'POST',
    headers: { [SECRET_HEADER]: env.RUN_SECRET, 'content-type': 'application/json' },
    body: JSON.stringify({ run_id: runId, query: runQuery(n) }),
    redirect: 'manual', // a redirect would forward the secret header to another host; a 3xx counts as a failure
    signal: headersDue.signal,
  })
    .catch(() => null)
    .finally(() => clearTimeout(timer));
  if (res?.ok && res.body) return new Response(res.body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });

  console.error(JSON.stringify({ message: 'agent function did not start', slug: n.slug, status: res?.status ?? 'unreachable' }));
  // Only an answer proves the run did not start. After a network error or the timeout it may be running and spending,
  // so the lost-run rule fails it after 10 minutes and keeps its 0.60.
  if (res) {
    await res.body?.cancel().catch(() => {});
    const at = new Date().toISOString();
    const db = env.guides_db;
    await db.batch([db.prepare(RELEASE_RUN_SQL).bind(at, runId), db.prepare(FAIL_GUIDE_SQL).bind(at, n.slug)]);
  }
  return refuse('unavailable', MESSAGES.unavailable, 503);
}
