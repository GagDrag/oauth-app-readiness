import Anthropic from '@anthropic-ai/sdk';
import { runGuide, type Deps } from '../agent/run';
import type { RunEvent } from '../shared/events';
import type { Guide } from '../shared/guide';
import { normalise } from '../shared/slug';
import { INDEX_SQL } from './index-sql';
import { capUsd, decide, RESERVE_USD, type DecideInput } from './limits';
import { sseStream } from './sse';
import { measure } from './measure';
import { verifyTurnstile } from './turnstile';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    const get = request.method === 'GET';

    if (get && pathname === '/api/status') return status(env);
    if (get && pathname === '/api/guides') return listGuides(env);
    const guide = pathname.match(/^\/api\/guides\/([a-z0-9_]+)$/);
    if (get && guide) return getGuide(env, guide[1]);
    if (request.method === 'POST' && pathname === '/api/generate') return generate(request, env, ctx);
    if (request.method === 'POST' && pathname === '/api/_measure') return measure(request, env, ctx); // TEMPORARY (T00 spike)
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
};

const today = (now: number) => new Date(now).toISOString().slice(0, 10);
// Both secrets are needed to run safely; without them generation stays off and cached guides still load.
const configured = (env: Env): env is Env & { TURNSTILE_SECRET: string; IP_SALT: string } => Boolean(env.TURNSTILE_SECRET && env.IP_SALT);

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

const refuse = (error: keyof typeof MESSAGES | 'bad_query', message: string, status: number, extra = {}) => json({ error, message, ...extra }, status);

async function generate(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const body = await request.json<{ query?: unknown; turnstile?: unknown }>().catch(() => ({ query: undefined, turnstile: undefined }));
  const query = typeof body.query === 'string' ? body.query : '';
  const n = normalise(query);
  if ('error' in n) return refuse('bad_query', n.error, 400);

  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  const ok = configured(env);
  if (ok && !(await verifyTurnstile(body.turnstile, env.TURNSTILE_SECRET, ip))) return refuse('turnstile', MESSAGES.turnstile, 403);

  const now = Date.now();
  const day = today(now);
  const ipHash = ok ? await sha256(ip + env.IP_SALT) : '';
  const db = env.guides_db;
  const [guide, running, ipRuns, spent] = await db.batch([
    db.prepare('SELECT badge, status, updated_at FROM guides WHERE slug = ?').bind(n.slug),
    db.prepare("SELECT started_at FROM runs WHERE slug = ? AND status = 'running' ORDER BY started_at DESC LIMIT 1").bind(n.slug),
    db.prepare('SELECT count(*) AS n FROM runs WHERE day = ? AND ip_hash = ?').bind(day, ipHash),
    db.prepare('SELECT coalesce(sum(cost_usd), 0) AS usd FROM runs WHERE day = ?').bind(day),
  ]);
  const cap = capUsd(env.DAILY_SPEND_CAP_USD);
  const decision = decide({
    cachedGuide: (guide.results[0] as DecideInput['cachedGuide']) ?? null,
    runningRow: (running.results[0] as DecideInput['runningRow']) ?? null,
    runsTodayForIp: (ipRuns.results[0] as { n: number }).n,
    spentTodayUsd: (spent.results[0] as { usd: number }).usd,
    capUsd: cap,
    reserveUsd: RESERVE_USD,
    now,
  });
  if (decision === 'cached') return json({ slug: n.slug, cached: true });
  if (!ok) return refuse('not_configured', MESSAGES.not_configured, 503);
  if (decision === 'running') return refuse('running', MESSAGES.running, 409, { slug: n.slug });
  if (decision === 'ip_limited') return refuse('ip_limited', MESSAGES.ip_limited, 429);
  if (decision === 'paused') return refuse('paused', MESSAGES.paused, 503);

  // Reserve before calling the model. The cap is checked again inside the insert, so parallel runs cannot overshoot it.
  const runId = crypto.randomUUID();
  const started = new Date(now).toISOString();
  const [reserved] = await db.batch([
    db
      .prepare(
        "INSERT INTO runs (id, slug, day, ip_hash, cost_usd, status, started_at) SELECT ?, ?, ?, ?, ?, 'running', ? " +
          'WHERE (SELECT coalesce(sum(cost_usd), 0) FROM runs WHERE day = ?) + ? <= ?',
      )
      .bind(runId, n.slug, day, ipHash, RESERVE_USD, started, day, RESERVE_USD, cap),
    // A stale ready guide stays readable until the new one replaces it.
    db
      .prepare(
        "INSERT INTO guides (slug, json, badge, status, updated_at) SELECT ?, NULL, 'agent_generated', 'running', ? " +
          "WHERE EXISTS (SELECT 1 FROM runs WHERE id = ?) ON CONFLICT(slug) DO UPDATE SET status = 'running', updated_at = excluded.updated_at WHERE guides.status != 'ready'",
      )
      .bind(n.slug, started, runId),
  ]);
  if (!reserved.meta.changes) return refuse('paused', MESSAGES.paused, 503);

  const sse = sseStream();
  const deps: Deps = {
    anthropic: new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }),
    fetch: (input, init) => fetch(input, init),
    now: () => Date.now(),
    log: (message, data) => console.log(JSON.stringify({ message, data })),
  };
  let cost = RESERVE_USD; // kept if the run fails: it may already have spent up to that
  const sink = async (event: RunEvent) => {
    if (event.type === 'guide') await saveGuide(env, event.guide); // first on screen with verify pending
    if (event.type === 'done') cost = event.cost_usd;
    sse.send(event);
  };
  const run = runGuide(query, sink, deps)
    .then(async (final) => {
      await saveGuide(env, final); // again, with the verifier's statuses
      await finishRun(env, runId, 'done', cost);
    })
    .catch(async (err) => {
      console.error(JSON.stringify({ message: 'generate failed', slug: n.slug, error: String(err) }));
      // runGuide's RunError carries what the failed run spent and whether a retry can help (false after a refusal).
      const { cost_usd, retryable } = err as { cost_usd?: unknown; retryable?: unknown };
      if (typeof cost_usd === 'number') cost = cost_usd;
      const retry = retryable !== false;
      sse.send({ type: 'error', message: retry ? 'The run failed. Try again in a minute.' : 'This guide could not be written.', retryable: retry }); // dropped if runGuide already sent one
      await finishRun(env, runId, 'failed', cost);
      await db.prepare("UPDATE guides SET status = 'failed', updated_at = ? WHERE slug = ? AND status = 'running'").bind(new Date().toISOString(), n.slug).run();
    })
    .finally(() => sse.close());
  ctx.waitUntil(run);
  return new Response(sse.readable, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}

async function saveGuide(env: Env, guide: Guide) {
  await env.guides_db
    .prepare(
      "INSERT INTO guides (slug, json, badge, status, updated_at) VALUES (?, ?, ?, 'ready', ?) " +
        "ON CONFLICT(slug) DO UPDATE SET json = excluded.json, badge = excluded.badge, status = 'ready', updated_at = excluded.updated_at",
    )
    .bind(guide.meta.slug, JSON.stringify(guide), guide.meta.badge, new Date().toISOString())
    .run();
}

async function finishRun(env: Env, id: string, status: 'done' | 'failed', costUsd: number) {
  await env.guides_db.prepare('UPDATE runs SET status = ?, cost_usd = ?, finished_at = ? WHERE id = ?').bind(status, costUsd, new Date().toISOString(), id).run();
}
