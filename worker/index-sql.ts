import { IP_RUNS_PER_DAY, RESERVE_USD, RUNNING_MS } from './limits';

// Index rows are built in SQL so the Worker never parses every guide (Free plan: 10 ms CPU per request).
// n and m match verifiedShare() in shared/guide.ts: a claim is any object with a "verify" key; stored guides only hold http(s) or #fn- URLs.
export const INDEX_SQL = `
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

// The reserve batch (spec section 7). Every limit is re-checked inside the insert, so parallel requests cannot pass them together.
// A run still "running" after 10 minutes was lost (closed tab, killed Worker): it becomes failed and keeps its 0.60.
export const LOST_RUNS_SQL = "UPDATE runs SET status = 'failed', finished_at = ? WHERE status = 'running' AND started_at < ?";

export const RESERVE_RUN_SQL = `
INSERT INTO runs (id, slug, day, ip_hash, cost_usd, status, started_at) SELECT ?, ?, ?, ?, ?, 'running', ?
WHERE (SELECT coalesce(sum(cost_usd), 0) FROM runs WHERE day = ?) + ? <= ?
  AND (SELECT count(*) FROM runs WHERE day = ? AND ip_hash = ?) < ?
  AND NOT EXISTS (SELECT 1 FROM runs WHERE slug = ? AND status = 'running' AND started_at > ?)`;

// A stale ready guide stays readable until the new one replaces it.
export const RESERVE_GUIDE_SQL = `
INSERT INTO guides (slug, json, badge, status, updated_at) SELECT ?, NULL, 'agent_generated', 'running', ?
WHERE EXISTS (SELECT 1 FROM runs WHERE id = ?)
ON CONFLICT(slug) DO UPDATE SET status = 'running', updated_at = excluded.updated_at WHERE guides.status != 'ready'`;

// The function could not start the run: give the reserve back and free the slug.
export const RELEASE_RUN_SQL = "UPDATE runs SET status = 'failed', cost_usd = 0, finished_at = ? WHERE id = ? AND status = 'running'";
export const FAIL_GUIDE_SQL = "UPDATE guides SET status = 'failed', updated_at = ? WHERE slug = ? AND status = 'running'";

// Settling a run (POST /api/_internal/settle). Binds: ?1 run id, ?2 slug, ?3 guide JSON ('' for a failed run), ?4 now, ?5 status, ?6 cost.
// The guide is checked here, in SQL, so the Worker never parses it: valid JSON, for this slug, made by the agent.
const RUNNING = "EXISTS (SELECT 1 FROM runs WHERE id = ?1 AND slug = ?2 AND status = 'running')";
const GUIDE_OK = "CASE WHEN json_valid(?3) THEN json_extract(?3, '$.meta.slug') = ?2 AND json_extract(?3, '$.meta.badge') = 'agent_generated' ELSE 0 END";

// Runs first in the batch, while the run is still running, so a second post for the same run saves nothing.
export const SETTLE_GUIDE_SQL = `
INSERT INTO guides (slug, json, badge, status, updated_at) SELECT ?2, ?3, 'agent_generated', 'ready', ?4
WHERE ?5 = 'done' AND ${RUNNING} AND ${GUIDE_OK}
ON CONFLICT(slug) DO UPDATE SET json = excluded.json, badge = excluded.badge, status = 'ready', updated_at = excluded.updated_at
WHERE guides.badge != 'hand_checked'`;

export const SETTLE_FAILED_GUIDE_SQL = `UPDATE guides SET status = 'failed', updated_at = ?4 WHERE ?5 = 'failed' AND slug = ?2 AND status = 'running' AND ${RUNNING}`;

// Changes one row only for a running run of this slug, and for done only with a guide that passed GUIDE_OK.
export const SETTLE_RUN_SQL = `
UPDATE runs SET status = ?5, cost_usd = ?6, finished_at = ?4
WHERE id = ?1 AND slug = ?2 AND status = 'running' AND (?5 = 'failed' OR (?5 = 'done' AND ${GUIDE_OK}))`;

export function reserveBinds(a: { runId: string; slug: string; ipHash: string; cap: number; now: number }) {
  const started = new Date(a.now).toISOString();
  const day = started.slice(0, 10);
  const cutoff = new Date(a.now - RUNNING_MS).toISOString();
  return {
    lost: [started, cutoff],
    run: [a.runId, a.slug, day, a.ipHash, RESERVE_USD, started, day, RESERVE_USD, a.cap, day, a.ipHash, IP_RUNS_PER_DAY, a.slug, cutoff],
    guide: [a.slug, started, a.runId],
  };
}
