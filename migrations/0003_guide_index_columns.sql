-- The library index (GET /api/guides) reads these columns instead of walking every guide's JSON on each load.
-- guide_index is the one definition of the index fields, computed from a guide's JSON; the triggers keep the columns
-- equal to it on every insert or json update (settle, load-guides), and the UPDATE at the end backfills existing rows once.
-- A claim is any object with a "verify" key and an http(s) source; it must count what claimsOf/verifiedShare in shared/guide.ts count.
ALTER TABLE guides ADD COLUMN app TEXT;
ALTER TABLE guides ADD COLUMN difficulty TEXT;
ALTER TABLE guides ADD COLUMN composio_status TEXT;
ALTER TABLE guides ADD COLUMN n INTEGER;
ALTER TABLE guides ADD COLUMN m INTEGER;
ALTER TABLE guides ADD COLUMN checked_on TEXT;

CREATE VIEW guide_index AS
SELECT g.slug,
  json_extract(g.json, '$.meta.app') AS app,
  json_extract(g.json, '$.body.tracks[0].difficulty') AS difficulty,
  json_extract(g.json, '$.meta.composio_status') AS composio_status,
  (SELECT count(*) FROM json_tree(g.json, '$.body') t
    WHERE t.type = 'object' AND json_extract(t.value, '$.verify') = 'confirmed'
      AND EXISTS (SELECT 1 FROM json_each(t.value, '$.sources') s WHERE json_extract(s.value, '$.url') LIKE 'http%')) AS n,
  (SELECT count(*) FROM json_tree(g.json, '$.body') t
    WHERE t.type = 'object' AND json_type(t.value, '$.verify') IS NOT NULL
      AND EXISTS (SELECT 1 FROM json_each(t.value, '$.sources') s WHERE json_extract(s.value, '$.url') LIKE 'http%')) AS m,
  json_extract(g.json, '$.meta.checked_on') AS checked_on
FROM guides g;

CREATE TRIGGER guides_index_on_insert AFTER INSERT ON guides BEGIN
  UPDATE guides SET (app, difficulty, composio_status, n, m, checked_on) =
    (SELECT app, difficulty, composio_status, n, m, checked_on FROM guide_index WHERE slug = NEW.slug)
  WHERE slug = NEW.slug;
END;

CREATE TRIGGER guides_index_on_json AFTER UPDATE OF json ON guides BEGIN
  UPDATE guides SET (app, difficulty, composio_status, n, m, checked_on) =
    (SELECT app, difficulty, composio_status, n, m, checked_on FROM guide_index WHERE slug = NEW.slug)
  WHERE slug = NEW.slug;
END;

-- One-time backfill: walks each stored guide's JSON once (about as many rows read as one old index load).
UPDATE guides SET (app, difficulty, composio_status, n, m, checked_on) =
  (SELECT app, difficulty, composio_status, n, m, checked_on FROM guide_index i WHERE i.slug = guides.slug);
