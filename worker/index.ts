import { SECRET_HEADER, SETTLE_PATH } from '../shared/internal';
import { typo } from '../shared/known';
import { normalise, runQuery, type Normalised } from '../shared/slug';
import { FAIL_GUIDE_SQL, INDEX_SQL, LOST_RUNS_SQL, RELEASE_RUN_SQL, RESERVE_GUIDE_SQL, RESERVE_RUN_SQL, reserveBinds } from './index-sql';
import { capUsd, decide, ipRunsPerDay, RESERVE_USD, type Decision, type DecideInput } from './limits';
import { settle } from './settle';
import { verifyTurnstile } from './turnstile';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const get = request.method === 'GET';

    if (get && pathname === '/api/status') return status(request, env);
    if (get && pathname === '/api/guides') return listGuides(env);
    const guide = pathname.match(/^\/api\/guides\/([A-Za-z0-9_]+)$/); // a hand-typed /g/Slack opens slack
    if (get && guide) return getGuide(env, guide[1].toLowerCase());
    if (request.method === 'POST' && pathname === '/api/generate') return generate(request, env);
    if (request.method === 'POST' && pathname === SETTLE_PATH) return settle(request, env);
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
    .all<{ slug: string; app: string; badge: string; difficulty: string; composio_status: string; n: number; m: number; unreadable: number; checked_on: string }>();
  // shortcut: browser cache only; the Cache API does nothing on *.workers.dev. With a custom domain, add an edge cache purged in settle.
  return Response.json(results.map(({ n, m, ...row }) => ({ ...row, verified: { n, m } })), { headers: { 'cache-control': 'max-age=60' } });
}

const MESSAGES = {
  paused: 'Live generation is paused for today because the daily budget is used up. Every guide in the library still works.',
  ip_limited: "You have used today's new guides. Try again tomorrow, or browse the library.", // no number: IP_RUNS_PER_DAY can lower it
  running: 'This guide is being written right now. It will open here when it is ready.',
  turnstile: 'The bot check did not pass. Reload the page and try again.',
  not_configured: 'Live generation is not switched on yet. Every guide in the library still works.',
  unavailable: 'Live generation could not start just now. Try again in a minute. Every guide in the library still works.',
};

const today = (now: number) => new Date(now).toISOString().slice(0, 10);
// Generation needs the bot check, the IP salt and the agent function (ADR 0011); without them it stays off and cached guides still load.
type Live = Env & { TURNSTILE_SECRET: string; IP_SALT: string; RUN_FN_URL: string; RUN_SECRET: string };
const configured = (env: Env): env is Live => Boolean(env.TURNSTILE_SECRET && env.IP_SALT && env.RUN_FN_URL && env.RUN_SECRET);

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function spentToday(env: Env, day: string): Promise<number> {
  const row = await env.guides_db.prepare('SELECT coalesce(sum(cost_usd), 0) AS usd FROM runs WHERE day = ?').bind(day).first<{ usd: number }>();
  return row?.usd ?? 0;
}

// The one count behind the per-IP limit, used by /api/generate and /api/status alike; runs_day_ip covers it.
const IP_RUNS_SQL = 'SELECT count(*) AS n FROM runs WHERE day = ? AND ip_hash = ?';
const ipHashOf = (ip: string, env: Live) => sha256(ip + env.IP_SALT);

/** Per visitor (no-store): the caller's runs left today come from its IP, which is never sent back, nor its hash. */
async function status(request: Request, env: Env): Promise<Response> {
  const base = { ok: true, turnstile_site_key: env.TURNSTILE_SITE_KEY };
  if (!configured(env)) return json({ ...base, generation: 'paused', reason: MESSAGES.not_configured });
  const day = today(Date.now());
  const paused = (await spentToday(env, day)) + RESERVE_USD > capUsd(env.DAILY_SPEND_CAP_USD);
  const limit = ipRunsPerDay(env.IP_RUNS_PER_DAY);
  // A failed count only leaves runs_left out: the page then says the limit without a number.
  const used = await env.guides_db
    .prepare(IP_RUNS_SQL)
    .bind(day, await ipHashOf(request.headers.get('CF-Connecting-IP') ?? '', env))
    .first<{ n: number }>()
    .then((r) => r?.n ?? 0, () => null);
  const left = used === null ? {} : { runs_left: Math.max(0, limit - used) };
  return json({ ...base, generation: paused ? 'paused' : 'open', reason: paused ? MESSAGES.paused : '', runs_per_day: limit, ...left });
}

type App = Exclude<Normalised, { error: string }>;

const refuse = (error: keyof typeof MESSAGES | 'bad_query' | 'did_you_mean', message: string, status: number, extra = {}) => json({ error, message, ...extra }, status);

/** The checks of spec section 7 after Turnstile, as one decision. */
async function check(env: Env, slug: string, ipHash: string, now: number): Promise<Decision> {
  const db = env.guides_db;
  const day = today(now);
  const [guide, running, ipRuns, spent] = await db.batch([
    db.prepare('SELECT badge, status, updated_at FROM guides WHERE slug = ?').bind(slug),
    db.prepare("SELECT started_at FROM runs WHERE slug = ? AND status = 'running' ORDER BY started_at DESC LIMIT 1").bind(slug),
    db.prepare(IP_RUNS_SQL).bind(day, ipHash),
    db.prepare('SELECT coalesce(sum(cost_usd), 0) AS usd FROM runs WHERE day = ?').bind(day),
  ]);
  return decide({
    cachedGuide: (guide.results[0] as DecideInput['cachedGuide']) ?? null,
    runningRow: (running.results[0] as DecideInput['runningRow']) ?? null,
    runsTodayForIp: (ipRuns.results[0] as { n: number }).n,
    ipRunsPerDay: ipRunsPerDay(env.IP_RUNS_PER_DAY),
    spentTodayUsd: (spent.results[0] as { usd: number }).usd,
    capUsd: capUsd(env.DAILY_SPEND_CAP_USD),
    reserveUsd: RESERVE_USD,
    now,
  });
}

async function generate(request: Request, env: Env): Promise<Response> {
  type Body = { query?: unknown; turnstile?: unknown; keep?: unknown };
  const body: Body = (await request.json<Body | null>().catch(() => null)) ?? {}; // the JSON body null parses without throwing
  const query = typeof body.query === 'string' ? body.query : '';
  const n = normalise(query);
  if ('error' in n) return refuse('bad_query', n.error, 400);
  // A near miss of a known name ("notionn") runs only when the request says keep, which the browser sends after Keep: an old
  // tab or a direct call skips the browser's question, so it is asked here too, before the bot check and any reserve. An
  // older page shows its fixed 400 line.
  const name = body.keep === true ? undefined : typo(query);
  if (name) return refuse('did_you_mean', `Did you mean ${name}? Reload the page to choose.`, 400, { name, typed: query.trim() });

  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  const live = configured(env);
  if (live && !(await verifyTurnstile(body.turnstile, env.TURNSTILE_SECRET, ip))) return refuse('turnstile', MESSAGES.turnstile, 403);
  return start(env, n, live ? await ipHashOf(ip, env) : '');
}

/** Checks the limits, reserves the run and hands it to the agent function. */
async function start(env: Env, n: App, ipHash: string): Promise<Response> {
  const now = Date.now();
  const live = configured(env);
  const refusal = (decision: Decision) => {
    if (decision === 'cached') return json({ slug: n.slug, cached: true });
    if (!live) return refuse('not_configured', MESSAGES.not_configured, 503);
    if (decision === 'running') return refuse('running', MESSAGES.running, 409, { slug: n.slug });
    if (decision === 'ip_limited') return refuse('ip_limited', MESSAGES.ip_limited, 429);
    if (decision === 'paused') return refuse('paused', MESSAGES.paused, 503);
  };
  const early = refusal(await check(env, n.slug, ipHash, now));
  if (early || !live) return early ?? refuse('not_configured', MESSAGES.not_configured, 503);

  // Reserve before calling the model. The insert re-checks every limit, so parallel requests cannot pass them together.
  const db = env.guides_db;
  const runId = crypto.randomUUID();
  const b = reserveBinds({ runId, slug: n.slug, ipHash, cap: capUsd(env.DAILY_SPEND_CAP_USD), ipLimit: ipRunsPerDay(env.IP_RUNS_PER_DAY), now });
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
