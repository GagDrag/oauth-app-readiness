-- Adds unreadable to the library index: the claims the verifier could not re-check because their cited pages could not be
-- read (verify "unreachable", shown as "could not re-check"), out of the same claims as m, so the library can say why a
-- verified share is low. Same pattern as migrations/0003: guide_index stays the one definition, the triggers keep the
-- columns equal to it on every write, and the UPDATE at the end backfills existing rows once.
ALTER TABLE guides ADD COLUMN unreadable INTEGER;

DROP TRIGGER guides_index_on_insert;
DROP TRIGGER guides_index_on_json;
DROP VIEW guide_index;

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
  (SELECT count(*) FROM json_tree(g.json, '$.body') t
    WHERE t.type = 'object' AND json_extract(t.value, '$.verify') = 'unreachable'
      AND EXISTS (SELECT 1 FROM json_each(t.value, '$.sources') s WHERE json_extract(s.value, '$.url') LIKE 'http%')) AS unreadable,
  json_extract(g.json, '$.meta.checked_on') AS checked_on
FROM guides g;

CREATE TRIGGER guides_index_on_insert AFTER INSERT ON guides BEGIN
  UPDATE guides SET (app, difficulty, composio_status, n, m, unreadable, checked_on) =
    (SELECT app, difficulty, composio_status, n, m, unreadable, checked_on FROM guide_index WHERE slug = NEW.slug)
  WHERE slug = NEW.slug;
END;

CREATE TRIGGER guides_index_on_json AFTER UPDATE OF json ON guides BEGIN
  UPDATE guides SET (app, difficulty, composio_status, n, m, unreadable, checked_on) =
    (SELECT app, difficulty, composio_status, n, m, unreadable, checked_on FROM guide_index WHERE slug = NEW.slug)
  WHERE slug = NEW.slug;
END;

-- One-time backfill: walks each stored guide's JSON once (about as many rows read as one old index load).
UPDATE guides SET unreadable = (SELECT unreadable FROM guide_index i WHERE i.slug = guides.slug);
