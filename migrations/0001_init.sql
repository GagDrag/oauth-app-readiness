-- Spec section 7. One row per guide; json holds the whole validated guide.
CREATE TABLE guides (
  slug TEXT PRIMARY KEY,
  json TEXT NOT NULL,
  badge TEXT NOT NULL,
  status TEXT NOT NULL, -- running | ready | failed
  updated_at TEXT NOT NULL
);

CREATE TABLE runs (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  day TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  cost_usd REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT
);

CREATE INDEX runs_day_ip ON runs (day, ip_hash);
