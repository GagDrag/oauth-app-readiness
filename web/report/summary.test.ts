import { describe, expect, it } from 'vitest';
import sample from '../../data/report.json';
import { Report, type EvalRow, type EvalRun } from '../../shared/report';
import { cellOutcome, headline, summarize } from './summary';

const row = (slug: string, field: string, expected: string, got: string, agree: boolean, scored?: boolean): EvalRow =>
  scored === undefined ? { slug, field, expected, got, agree } : { slug, field, expected, got, agree, scored };
const base = { updated_on: '2026-12-08', hand_checks: [], field_notes: [] };
const run: EvalRun = {
  run_at: '2026-12-08T09:30:00.000Z',
  fake: false,
  apps: 13,
  valid: 12,
  tested: 0,
  median_verified_share: 0.734,
  median_cost_usd: 0.41,
  median_seconds_to_guide: 71.2,
  target_seconds: 90,
  spent_usd: 6.125,
  retries: 1,
  split_votes: 2,
  checks: [
    { check: 'Difficulty exact', need: 'at least 10 of 13', got: '11 of 13', pass: true },
    { check: 'Median cost', need: 'at most 0.50 USD', got: '0.410 USD', pass: true },
  ],
  passed: true,
};

describe('cellOutcome', () => {
  it('reads exact matches as agree, near matches as partial, misses as disagree', () => {
    expect(cellOutcome(row('a', 'band_limited', 'days', 'days', true))).toBe('agree');
    expect(cellOutcome(row('a', 'band_limited', 'days', 'weeks', true))).toBe('partial');
    expect(cellOutcome(row('a', 'band_limited', 'days', 'months', false))).toBe('disagree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'stated', true))).toBe('agree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'missing', false))).toBe('partial');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'contradicted', false))).toBe('disagree');
  });

  it('reads a row marked scored: false as unscored', () => {
    expect(cellOutcome(row('a', 'band_limited', 'no expected value', 'days', false, false))).toBe('unscored');
  });
});

describe('summarize', () => {
  const evals = [
    row('github', 'difficulty', 'self_serve', 'self_serve', true),
    row('github', 'band_limited', 'no expected value', 'days', false, false),
    row('slack', 'difficulty', 'self_serve', 'heavy_review', false),
    row('slack', 'band_limited', 'days', 'weeks', true),
    row('zoom', 'run', 'valid guide', 'timeout after 600 s', false),
  ];
  const s = summarize(Report.parse({ ...base, evals }));

  it('counts each field without unscored rows and without failed runs', () => {
    expect(s.fields).toEqual([
      { field: 'difficulty', agree: 1, partial: 0, disagree: 1 },
      { field: 'band_limited', agree: 0, partial: 1, disagree: 0 },
    ]);
  });

  it('lists every app, and the reason for each failed run', () => {
    expect(s.apps).toEqual(['github', 'slack', 'zoom']);
    expect(s.failed).toEqual({ zoom: 'timeout after 600 s' });
  });

  it('has no fields on the sample report, which has no eval rows', () => {
    expect(summarize(Report.parse(sample)).fields).toEqual([]);
  });
});

describe('headline', () => {
  it('takes the verdict from eval_run.passed and shows date, money spent, retries and split votes', () => {
    expect(headline(run)).toEqual({ verdict: 'Pass', fake: false, date: '2026-12-08', spent: '6.13 USD', retries: '1', splitVotes: '2' });
    expect(headline({ ...run, passed: false }).verdict).toBe('Fail');
  });

  it('flags a fake run', () => {
    expect(headline({ ...run, fake: true }).fake).toBe(true);
  });

  it('says No data for everything when there is no eval run', () => {
    expect(headline(undefined)).toEqual({ verdict: 'Not decided yet', fake: false, date: 'No data', spent: 'No data', retries: 'No data', splitVotes: 'No data' });
  });
});
