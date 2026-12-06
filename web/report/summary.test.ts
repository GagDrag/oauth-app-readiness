import { describe, expect, it } from 'vitest';
import sample from '../../data/report.json';
import { Report, type EvalRow } from '../../shared/report';
import { cellOutcome, summarize } from './summary';

const row = (slug: string, field: string, expected: string, got: string, agree: boolean): EvalRow => ({ slug, field, expected, got, agree });
const apps = Array.from({ length: 13 }, (_, i) => `app${i}`);

// 13 apps: difficulty exact on 10, bands agree on 33 of 39, facts 46 of 65 stated with 2 contradicted.
function passingEvals(): EvalRow[] {
  return apps.flatMap((slug, i) => [
    row(slug, 'difficulty', 'self_serve', i < 10 ? 'self_serve' : 'heavy_review', i < 10),
    ...['band_own_account', 'band_limited', 'band_unlimited'].map((f, j) => {
      const k = i * 3 + j; // 0..38: 33 agree (30 exact, 3 one band apart), 6 disagree
      return k < 30 ? row(slug, f, 'days', 'days', true) : k < 33 ? row(slug, f, 'days', 'weeks', true) : row(slug, f, 'days', 'months', false);
    }),
    row(slug, 'cost_to_unlimited', 'none', 'none', true),
    ...[1, 2, 3, 4, 5].map((n) => {
      const k = i * 5 + n - 1; // 0..64: 46 stated, 17 missing, 2 contradicted
      return row(slug, `fact_${n}`, 'a fact', k < 46 ? 'stated' : k < 63 ? 'missing' : 'contradicted', k < 46);
    }),
  ]);
}
const base = { updated_on: '2026-12-08', hand_checks: [], field_notes: [] };

describe('cellOutcome', () => {
  it('reads exact matches as agree, near matches as partial, misses as disagree', () => {
    expect(cellOutcome(row('a', 'band_limited', 'days', 'days', true))).toBe('agree');
    expect(cellOutcome(row('a', 'band_limited', 'days', 'weeks', true))).toBe('partial');
    expect(cellOutcome(row('a', 'band_limited', 'days', 'months', false))).toBe('disagree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'stated', true))).toBe('agree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'missing', false))).toBe('partial');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'contradicted', false))).toBe('disagree');
  });
});

describe('summarize', () => {
  it('passes each eval criterion exactly at its threshold', () => {
    const s = summarize(Report.parse({ ...base, evals: passingEvals() }));
    const byName = Object.fromEntries(s.criteria.map((c) => [c.id, c]));
    expect(byName.difficulty).toMatchObject({ got: '10 of 13', pass: true });
    expect(byName.bands).toMatchObject({ got: '33 of 39', pass: true });
    expect(byName.facts).toMatchObject({ got: '46 of 65 stated, 2 contradicted', pass: true });
  });

  it('fails a criterion one short of its threshold', () => {
    const evals = passingEvals().map((r) => (r.slug === 'app0' && r.field === 'difficulty' ? { ...r, got: 'heavy_review', agree: false } : r));
    const s = summarize(Report.parse({ ...base, evals }));
    expect(s.criteria.find((c) => c.id === 'difficulty')).toMatchObject({ got: '9 of 13', pass: false });
    expect(s.pass).toBe(false);
  });

  it('fails facts on a third contradiction even with enough stated', () => {
    const evals = passingEvals().map((r) => (r.slug === 'app12' && r.field === 'fact_1' ? { ...r, got: 'contradicted' } : r));
    expect(summarize(Report.parse({ ...base, evals })).criteria.find((c) => c.id === 'facts')!.pass).toBe(false);
  });

  it('never calls the run a pass while a criterion has no data in the report', () => {
    const s = summarize(Report.parse({ ...base, evals: passingEvals() }));
    expect(s.criteria.filter((c) => c.pass === null).map((c) => c.id)).toEqual(['finished', 'tested', 'verified_share', 'cost', 'time']);
    expect(s.pass).toBeNull();
  });

  it('counts agreement per field', () => {
    const s = summarize(Report.parse({ ...base, evals: passingEvals() }));
    expect(s.fields.find((f) => f.field === 'difficulty')).toEqual({ field: 'difficulty', agree: 10, partial: 0, disagree: 3 });
    expect(s.fields.find((f) => f.field === 'cost_to_unlimited')).toEqual({ field: 'cost_to_unlimited', agree: 13, partial: 0, disagree: 0 });
    expect(s.apps).toHaveLength(13);
  });

  it('reports no data for every criterion on the sample report, which has no eval rows', () => {
    const s = summarize(Report.parse(sample));
    expect(s.criteria.every((c) => c.pass === null)).toBe(true);
    expect(s.pass).toBeNull();
    expect(s.fields).toEqual([]);
  });
});
