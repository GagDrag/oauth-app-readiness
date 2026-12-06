// POST /api/_internal/settle: the agent function posts the end of a run here (ADR 0011).
// Kept cheap for the 10 ms CPU limit: the Worker reads four headers and the body as text; D1 checks the guide JSON.
import { readCapped, sameSecret, SECRET_HEADER } from '../shared/internal';
import { SETTLE_FAILED_GUIDE_SQL, SETTLE_GUIDE_SQL, SETTLE_RUN_SQL } from './index-sql';

const MAX_GUIDE = 512 * 1024; // stored guides are tens of KB
const MAX_COST_USD = 100; // one run costs well under 1 USD; this only stops a nonsense value

const answer = (body: unknown, status: number) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function settle(request: Request, env: Env): Promise<Response> {
  const secret = env.RUN_SECRET;
  if (!secret || !sameSecret(request.headers.get(SECRET_HEADER), secret)) return answer({ error: 'Not found.' }, 404);
  const h = request.headers;
  const runId = h.get('x-run-id') ?? '';
  const slug = h.get('x-run-slug') ?? '';
  const status = h.get('x-run-status');
  const cost = Number(h.get('x-run-cost') || NaN);
  if (!runId || runId.length > 64 || !slug || slug.length > 100 || (status !== 'done' && status !== 'failed') || !(cost >= 0 && cost <= MAX_COST_USD)) {
    return answer({ error: 'Bad headers.' }, 400);
  }
  const guide = await readCapped(request, MAX_GUIDE);
  if (guide === null) return answer({ error: 'Body too large.' }, 413);
  if (status === 'done' && !guide) return answer({ error: 'A done run needs its guide.' }, 400);

  const db = env.guides_db;
  const binds = [runId, slug, status === 'done' ? guide : '', new Date().toISOString(), status, cost];
  // One transaction: the guide statements check the run is still running, then the run update settles it.
  const [, , run] = await db.batch([
    db.prepare(SETTLE_GUIDE_SQL).bind(...binds.slice(0, 5)),
    db.prepare(SETTLE_FAILED_GUIDE_SQL).bind(...binds.slice(0, 5)),
    db.prepare(SETTLE_RUN_SQL).bind(...binds),
  ]);
  if (!run.meta.changes) return answer({ error: 'No such running run, or the guide does not match it.' }, 409);
  return answer({ settled: true }, 200);
}
