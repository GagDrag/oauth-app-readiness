import Anthropic from '@anthropic-ai/sdk';
import { runGuide, type Deps } from '../agent/run';
import { toSse, type RunEvent } from '../shared/events';
import { measure } from './measure';

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);
    const get = request.method === 'GET';

    if (get && pathname === '/api/status') {
      return json({ ok: true, generation: 'open', reason: '', turnstile_site_key: env.TURNSTILE_SITE_KEY });
    }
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

// Index rows are built in SQL so the Worker never parses every guide (Free plan: 10 ms CPU per request).
// Must count the same claims as claimsOf()/verifiedShare() in shared/guide.ts, which build "N of M" on the guide page.
// n and m match verifiedShare() in shared/guide.ts: a claim is any object with a "verify" key; stored guides only hold http(s) or #fn- URLs.
const INDEX_SQL = `
WITH claims AS (
  SELECT g.slug, json_extract(t.value, '$.verify') AS verify
  FROM guides g, json_tree(g.json, '$.body') t
  WHERE g.status = 'ready' AND t.type = 'object' AND json_type(t.value, '$.verify') IS NOT NULL
    AND EXISTS (SELECT 1 FROM json_each(t.value, '$.sources') s WHERE json_extract(s.value, '$.url') LIKE 'http%')
)
SELECT g.slug,
  json_extract(g.json, '$.meta.app') AS app,
  g.badge,
  json_extract(g.json, '$.body.tracks[0].difficulty') AS difficulty,
  json_extract(g.json, '$.meta.composio_status') AS composio_status,
  (SELECT count(*) FROM claims c WHERE c.slug = g.slug AND c.verify = 'confirmed') AS n,
  (SELECT count(*) FROM claims c WHERE c.slug = g.slug) AS m,
  json_extract(g.json, '$.meta.checked_on') AS checked_on
FROM guides g WHERE g.status = 'ready' ORDER BY g.slug`;

async function listGuides(env: Env): Promise<Response> {
  const { results } = await env.guides_db
    .prepare(INDEX_SQL)
    .all<{ slug: string; app: string; badge: string; difficulty: string; composio_status: string; n: number; m: number; checked_on: string }>();
  return json(results.map(({ n, m, ...row }) => ({ ...row, verified: { n, m } })));
}

// Stub until T07: no checks, streams the fixture through runGuide.
async function generate(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const body = await request.json<{ query?: unknown }>().catch(() => ({ query: undefined }));
  const query = typeof body.query === 'string' ? body.query : '';
  const stream = new TextEncoderStream();
  const writer = stream.writable.getWriter();
  const send = (event: RunEvent) => writer.write(toSse(event));
  const deps: Deps = {
    anthropic: new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }),
    fetch: (input, init) => fetch(input, init),
    now: () => Date.now(),
    log: (message, data) => console.log(JSON.stringify({ message, data })),
  };
  const run = runGuide(query, send, deps)
    .catch(async (err) => {
      console.error(JSON.stringify({ message: 'generate failed', error: String(err) }));
      await send({ type: 'error', message: 'The run failed. Try again in a minute.', retryable: true });
    })
    .finally(() => writer.close());
  ctx.waitUntil(run);
  return new Response(stream.readable, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}
