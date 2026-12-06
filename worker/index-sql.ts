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
