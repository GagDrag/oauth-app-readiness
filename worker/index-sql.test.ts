import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import github from '../data/guides/github.json';
import { RunEvent } from '../shared/events';
import { claimsOf, Guide, verifiedShare } from '../shared/guide';
import {
  FAIL_GUIDE_SQL,
  INDEX_SQL,
  LOST_RUNS_SQL,
  RELEASE_RUN_SQL,
  RESERVE_GUIDE_SQL,
  RESERVE_RUN_SQL,
  SETTLE_FAILED_GUIDE_SQL,
  SETTLE_GUIDE_SQL,
  SETTLE_RUN_SQL,
  loadGuideSql,
  reserveBinds,
} from './index-sql';

// The oracle: the index query before migrations/0003, which walked every guide's JSON on each load (plus unreadable, 0004).
const OLD_INDEX_SQL = `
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
  (SELECT count(*) FROM claims c WHERE c.slug = g.slug AND c.verify = 'unreachable') AS unreadable,
  json_extract(g.json, '$.meta.checked_on') AS checked_on
FROM guides g WHERE g.status = 'ready' ORDER BY g.slug`;

const events = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => RunEvent.parse(JSON.parse(line)));
const slackPending = events.flatMap((e) => (e.type === 'guide' ? [e.guide] : []))[0]; // agent_generated, slug "slack"

function applyVerifyEvents(guide: Guide): Guide {
  const out = structuredClone(guide);
  for (const e of events) {
    if (e.type !== 'verify') continue;
    const claim = e.path.split('/').slice(1).reduce((node: any, key) => node[key], out);
    Object.assign(claim, { level: e.level, verify: e.verify });
  }
  return Guide.parse(out);
}
const slackVerified = applyVerifyEvents(slackPending);
const hand = Guide.parse(github);
const asSlug = (g: Guide, slug: string) => ({ ...g, meta: { ...g.meta, slug } });
// A guide whose claims have no http(s) source, and one with no claims at all: both count 0 of 0.
const unsourced = JSON.parse(JSON.stringify(asSlug(hand, 'unsourced')).replace(/"url":"https?:[^"]*"/g, '"url":"#fn-x"'));
const empty = { meta: { ...hand.meta, slug: 'empty' }, body: { tracks: [] } };

const MIGRATIONS = readdirSync('migrations').sort();
function db(upTo = MIGRATIONS.length) {
  const d = new DatabaseSync(':memory:');
  for (const f of MIGRATIONS.slice(0, upTo)) d.exec(readFileSync(`migrations/${f}`, 'utf8'));
  return d;
}
const rows = (d: DatabaseSync, sql: string) => JSON.parse(JSON.stringify(d.prepare(sql).all()));
const put = (d: DatabaseSync, slug: string, json: unknown, badge: string, status = 'ready') =>
  d.prepare('INSERT INTO guides (slug, json, badge, status, updated_at) VALUES (?, ?, ?, ?, ?)').run(slug, json === null ? null : JSON.stringify(json), badge, status, '2026-12-06');
function fixtures(d: DatabaseSync) {
  put(d, 'github', hand, 'hand_checked');
  put(d, 'slack', slackVerified, 'agent_generated');
  put(d, 'slack_pending', asSlug(slackPending, 'slack_pending'), 'agent_generated');
  put(d, 'unsourced', unsourced, 'hand_checked');
  put(d, 'empty', empty, 'hand_checked');
  put(d, 'running', null, 'agent_generated', 'running');
  put(d, 'failed', null, 'agent_generated', 'failed');
}
const expectSameIndex = (d: DatabaseSync) => {
  const now = rows(d, INDEX_SQL);
  expect(now).toEqual(rows(d, OLD_INDEX_SQL));
  return now as { slug: string; n: number; m: number }[];
};

describe('INDEX_SQL verified share', () => {
  // The home page index stores the verified share in SQL; it must equal verifiedShare() on the guide page.
  const guides = { github: hand, 'slack (verify pending)': slackPending, 'slack (verified)': slackVerified };
  for (const [name, guide] of Object.entries(guides)) {
    it(`matches verifiedShare on ${name}`, () => {
      const d = db();
      put(d, guide.meta.slug, guide, guide.meta.badge);
      put(d, 'pending', null, 'agent_generated', 'running'); // a running row has no json yet
      const [row, ...rest] = rows(d, INDEX_SQL);
      expect(rest).toEqual([]);
      expect({ n: row.n, m: row.m }).toEqual(verifiedShare(guide));
    });
  }
  it('has at least one confirmed claim in a case, so n is really compared', () => {
    expect(verifiedShare(slackVerified).n).toBeGreaterThan(0);
  });
});

describe('INDEX_SQL reads columns, not guide JSON', () => {
  it('returns exactly what the old JSON-walking query returned', () => {
    const d = db();
    fixtures(d);
    const index = expectSameIndex(d);
    expect(index.map((r) => r.slug)).toEqual(['empty', 'github', 'slack', 'slack_pending', 'unsourced']); // no running or failed row
    expect(index.find((r) => r.slug === 'unsourced')).toMatchObject({ n: 0, m: 0 });
    expect(index.find((r) => r.slug === 'empty')).toMatchObject({ n: 0, m: 0, difficulty: null });
  });

  it('has no json in its text, and its plan scans only the guides table', () => {
    expect(INDEX_SQL).not.toMatch(/json/i);
    const d = db();
    const plan = (sql: string) => rows(d, `EXPLAIN QUERY PLAN ${sql}`).map((r: { detail: string }) => r.detail);
    expect(plan(INDEX_SQL)).toEqual([expect.stringMatching(/^SCAN guides\b/)]);
    expect(plan(OLD_INDEX_SQL).join('\n')).toMatch(/VIRTUAL TABLE/); // the old query walked json_tree per guide
  });

  it('unreadable counts the "could not re-check" claims with an http(s) source, on all stored guides', () => {
    const d = db();
    const dirs = ['data/guides', 'data/batch/guides'];
    const all = dirs.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => Guide.parse(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')))));
    for (const g of all) put(d, g.meta.slug, g, g.meta.badge);
    const index = expectSameIndex(d) as unknown as { slug: string; unreadable: number }[];
    const want = all.map((g) => ({
      slug: g.meta.slug,
      unreadable: claimsOf(g).filter(({ claim }) => claim.verify === 'unreachable' && claim.sources.some((s) => /^https?:/.test(s.url))).length,
    }));
    expect(index.map(({ slug, unreadable }) => ({ slug, unreadable }))).toEqual(want.sort((a, b) => (a.slug < b.slug ? -1 : 1)));
    expect(want.reduce((s, w) => s + w.unreadable, 0)).toBeGreaterThan(0);
  });

  it('migration 0004 backfills unreadable on rows that existed before it', () => {
    const d = db(3);
    fixtures(d);
    for (const f of MIGRATIONS.slice(3)) d.exec(readFileSync(`migrations/${f}`, 'utf8'));
    expect(expectSameIndex(d)).toHaveLength(5);
  });

  it('migration 0003 backfills rows that existed before it', () => {
    const d = db(2);
    fixtures(d);
    for (const f of MIGRATIONS.slice(2)) d.exec(readFileSync(`migrations/${f}`, 'utf8'));
    expect(expectSameIndex(d)).toHaveLength(5);
  });
});

describe('every write path keeps the index columns equal to the JSON', () => {
  const NOW = Date.parse('2026-12-06T12:00:00Z');
  const reserve = (d: DatabaseSync, slug: string, runId: string) => {
    const b = reserveBinds({ runId, slug, ipHash: 'ip', cap: 100, ipLimit: 100, now: NOW });
    d.prepare(LOST_RUNS_SQL).run(...b.lost);
    d.prepare(RESERVE_RUN_SQL).run(...b.run);
    d.prepare(RESERVE_GUIDE_SQL).run(...b.guide);
  };
  const settle = (d: DatabaseSync, runId: string, slug: string, guide: string, status: 'done' | 'failed') => {
    const binds = [runId, slug, guide, new Date(NOW).toISOString(), status, 0.3];
    d.prepare(SETTLE_GUIDE_SQL).run(...binds.slice(0, 5));
    d.prepare(SETTLE_FAILED_GUIDE_SQL).run(...binds.slice(0, 5));
    d.prepare(SETTLE_RUN_SQL).run(...binds);
  };

  it('the loader: insert, then update in place', () => {
    const d = db();
    d.exec(loadGuideSql('slack', JSON.stringify(slackPending), 'agent_generated', '2026-12-06'));
    d.exec(loadGuideSql('github', JSON.stringify(hand), 'hand_checked', '2026-12-06'));
    const before = expectSameIndex(d);
    d.exec(loadGuideSql('slack', JSON.stringify(slackVerified), 'agent_generated', '2026-12-07'));
    const after = expectSameIndex(d);
    expect(after.find((r) => r.slug === 'slack')!.n).toBeGreaterThan(before.find((r) => r.slug === 'slack')!.n);
  });

  it('reserve, settle done (new guide and replacing a ready one), settle failed, and release', () => {
    const d = db();
    fixtures(d);
    reserve(d, 'slack', 'r1'); // a ready guide stays listed while it reruns
    reserve(d, 'notion', 'r2');
    reserve(d, 'linear', 'r3');
    reserve(d, 'asana', 'r4');
    expectSameIndex(d);

    const notion = JSON.stringify({ ...slackVerified, meta: { ...slackVerified.meta, slug: 'notion', app: 'Notion' } });
    settle(d, 'r2', 'notion', notion, 'done');
    settle(d, 'r1', 'slack', JSON.stringify(slackPending), 'done');
    settle(d, 'r3', 'linear', '', 'failed');
    d.prepare(RELEASE_RUN_SQL).run('2026-12-06', 'r4');
    d.prepare(FAIL_GUIDE_SQL).run('2026-12-06', 'asana');

    const index = expectSameIndex(d);
    expect(index.map((r) => r.slug)).toEqual(['empty', 'github', 'notion', 'slack', 'slack_pending', 'unsourced']);
    expect(index.find((r) => r.slug === 'slack')).toMatchObject(verifiedShare(slackPending));
    expect(rows(d, "SELECT slug, status FROM guides WHERE slug IN ('linear', 'asana') ORDER BY slug")).toEqual([
      { slug: 'asana', status: 'failed' },
      { slug: 'linear', status: 'failed' },
    ]);
  });
});
