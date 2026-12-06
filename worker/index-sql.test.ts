import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import github from '../data/guides/github.json';
import { RunEvent } from '../shared/events';
import { Guide, verifiedShare } from '../shared/guide';
import { INDEX_SQL } from './index-sql';

// The home page index computes the verified share in SQL; it must equal verifiedShare() on the guide page.
const events = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => RunEvent.parse(JSON.parse(line)));
const slackPending = events.flatMap((e) => (e.type === 'guide' ? [e.guide] : []))[0];

function applyVerifyEvents(guide: Guide): Guide {
  const out = structuredClone(guide);
  for (const e of events) {
    if (e.type !== 'verify') continue;
    const claim = e.path.split('/').slice(1).reduce((node: any, key) => node[key], out);    Object.assign(claim, { level: e.level, verify: e.verify });
  }
  return Guide.parse(out);
}

function indexShare(guide: Guide) {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE guides (slug TEXT PRIMARY KEY, json TEXT, badge TEXT NOT NULL, status TEXT NOT NULL, updated_at TEXT NOT NULL)');
  db.prepare("INSERT INTO guides VALUES (?, ?, ?, 'ready', '2026-12-06')").run(guide.meta.slug, JSON.stringify(guide), guide.meta.badge);
  db.prepare("INSERT INTO guides VALUES ('pending', NULL, 'agent_generated', 'running', '2026-12-06')").run(); // a running row has no json yet
  const rows = db.prepare(INDEX_SQL).all() as { slug: string; n: number; m: number }[];
  expect(rows.map((r) => r.slug)).toEqual([guide.meta.slug]);
  return { n: rows[0].n, m: rows[0].m };
}

describe('INDEX_SQL verified share', () => {
  const guides = { github: Guide.parse(github), 'slack (verify pending)': slackPending, 'slack (verified)': applyVerifyEvents(slackPending) };
  for (const [name, guide] of Object.entries(guides)) {
    it(`matches verifiedShare on ${name}`, () => {
      expect(indexShare(guide)).toEqual(verifiedShare(guide));
    });
  }
  it('has at least one confirmed claim in a case, so n is really compared', () => {
    expect(verifiedShare(guides['slack (verified)']).n).toBeGreaterThan(0);
  });
});
