import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOST_RUNS_SQL, RESERVE_GUIDE_SQL, RESERVE_RUN_SQL, SAVE_GUIDE_SQL, reserveBinds } from './index-sql';
import { IP_RUNS_PER_DAY, RESERVE_USD } from './limits';

// The reserve batch, run against the real migrations in node:sqlite. D1 runs a batch as one transaction, so each reserve is atomic.
function db() {
  const d = new DatabaseSync(':memory:');
  for (const f of ['0001_init.sql', '0002_guides_json_nullable.sql']) d.exec(readFileSync(`migrations/${f}`, 'utf8'));
  return d;
}
const NOW = Date.parse('2026-12-06T12:00:00Z');
let n = 0;
function reserve(d: DatabaseSync, o: { slug?: string; ipHash?: string; cap?: number; now?: number } = {}) {
  const b = reserveBinds({ runId: `r${n++}`, slug: o.slug ?? `app${n}`, ipHash: o.ipHash ?? 'ip-a', cap: o.cap ?? 10, now: o.now ?? NOW });
  d.prepare(LOST_RUNS_SQL).run(...b.lost);
  const changes = Number(d.prepare(RESERVE_RUN_SQL).run(...b.run).changes);
  d.prepare(RESERVE_GUIDE_SQL).run(...b.guide);
  return changes;
}
const runs = (d: DatabaseSync) => d.prepare('SELECT slug, status, cost_usd, ip_hash FROM runs ORDER BY started_at, id').all() as { slug: string; status: string; cost_usd: number; ip_hash: string }[];

describe('reserving a run', () => {
  it('lets one IP reserve 10 runs a day even when 17 arrive together', () => {
    const d = db();
    const results = Array.from({ length: 17 }, () => reserve(d, { cap: 100 }));
    expect(results.filter((c) => c === 1)).toHaveLength(IP_RUNS_PER_DAY);
    expect(reserve(d, { ipHash: 'ip-b', cap: 100 })).toBe(1); // another IP still can
  });

  it('never lets the reservations cross the daily cap', () => {
    const d = db();
    const results = Array.from({ length: 5 }, (_, i) => reserve(d, { ipHash: `ip-${i}`, cap: 2 }));
    expect(results).toEqual([1, 1, 1, 0, 0]); // 3 x 0.60 = 1.80 fits under 2, a fourth would not
    expect(runs(d).reduce((s, r) => s + r.cost_usd, 0)).toBeCloseTo(3 * RESERVE_USD, 9);
  });

  it('runs one slug at most once at a time', () => {
    const d = db();
    expect(reserve(d, { slug: 'notion' })).toBe(1);
    expect(reserve(d, { slug: 'notion', ipHash: 'ip-b' })).toBe(0);
    expect(runs(d).filter((r) => r.slug === 'notion')).toHaveLength(1);
  });

  it('marks a run older than 10 minutes failed, keeps its 0.60, and lets the slug run again', () => {
    const d = db();
    expect(reserve(d, { slug: 'notion', now: NOW - 11 * 60_000 })).toBe(1);
    expect(reserve(d, { slug: 'notion', ipHash: 'ip-b' })).toBe(1);
    const notion = runs(d).filter((r) => r.slug === 'notion');
    expect(notion.map((r) => [r.status, r.cost_usd])).toEqual([['failed', RESERVE_USD], ['running', RESERVE_USD]]);
  });

  it('inserts the guide row as running with no json, and keeps a ready guide readable', () => {
    const d = db();
    d.prepare("INSERT INTO guides VALUES ('linear', '{}', 'agent_generated', 'ready', '2026-10-01')").run();
    reserve(d, { slug: 'notion' });
    reserve(d, { slug: 'linear' });
    const rows = d.prepare('SELECT slug, json, status FROM guides ORDER BY slug').all();
    expect(rows).toEqual([{ slug: 'linear', json: '{}', status: 'ready' }, { slug: 'notion', json: null, status: 'running' }]);
  });
});

describe('saving a guide', () => {
  it('never overwrites a hand-checked guide', () => {
    const d = db();
    d.prepare("INSERT INTO guides VALUES ('github', '{\"hand\":1}', 'hand_checked', 'ready', '2026-12-01')").run();
    d.prepare(SAVE_GUIDE_SQL).run('github', '{"agent":1}', 'agent_generated', '2026-12-06');
    d.prepare(SAVE_GUIDE_SQL).run('notion', '{"agent":1}', 'agent_generated', '2026-12-06');
    expect(d.prepare('SELECT slug, json, badge FROM guides ORDER BY slug').all()).toEqual([
      { slug: 'github', json: '{"hand":1}', badge: 'hand_checked' },
      { slug: 'notion', json: '{"agent":1}', badge: 'agent_generated' },
    ]);
  });
});
