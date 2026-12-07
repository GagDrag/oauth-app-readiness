-- Spec section 7: json is nullable, so T07 can insert a 'running' row before any guide exists.
-- SQLite cannot drop NOT NULL in place, so rebuild the table. 0001 is already applied remotely; do not edit it.
CREATE TABLE guides_new (
  slug TEXT PRIMARY KEY,
  json TEXT,
  badge TEXT NOT NULL,
  status TEXT NOT NULL, -- running | ready | failed
  updated_at TEXT NOT NULL
);
INSERT INTO guides_new (slug, json, badge, status, updated_at) SELECT slug, json, badge, status, updated_at FROM guides;
DROP TABLE guides;
ALTER TABLE guides_new RENAME TO guides;
