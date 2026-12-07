import { describe, expect, it } from 'vitest';
import { Report, type EvalRow, type EvalRun } from '../../shared/report';
import { cellOutcome, headline, history, summarize } from './summary';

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
  dropped_votes: 1,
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
    expect(cellOutcome(row('a', 'fact_1', 'x', 'partial', false))).toBe('partial');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'missing', false))).toBe('disagree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'contradicted', false))).toBe('disagree');
  });

  it('reads a row marked scored: false as unscored', () => {
    expect(cellOutcome(row('a', 'band_limited', 'no expected value', 'days', false, false))).toBe('unscored');
  });

  it('reads a fact the judge never judged as not judged', () => {
    expect(cellOutcome(row('a', 'fact_1', 'x', 'not judged', false, false))).toBe('not_judged');
  });
});

describe('summarize', () => {
  const evals = [
    row('github', 'difficulty', 'self_serve', 'self_serve', true),
    row('github', 'band_limited', 'no expected value', 'days', false, false),
    row('slack', 'difficulty', 'self_serve', 'heavy_review', false),
    row('slack', 'band_limited', 'days', 'weeks', true),
    row('zoom', 'run', 'valid guide', 'timeout after 600 s', false),
    row('twitter', 'run', 'valid guide', 'not run: stopped by the spend cap', false),
    row('github', 'fact_1', 'a', 'stated', true),
    row('github', 'fact_2', 'b', 'partial', false),
    row('github', 'fact_3', 'c', 'missing', false),
    row('github', 'fact_4', 'd', 'contradicted', false),
    row('slack', 'fact_1', 'a', 'not judged', false, false),
    row('slack', 'judge', 'judge verdicts', 'judge failed: all 3 judge votes were malformed', false, false),
  ];
  const s = summarize(Report.parse({ ...base, evals }));

  it('counts each field without unscored rows, failed runs or judge rows', () => {
    expect(s.fields).toEqual([
      { field: 'difficulty', agree: 1, partial: 0, disagree: 1 },
      { field: 'band_limited', agree: 0, partial: 1, disagree: 0 },
      { field: 'fact_1', agree: 1, partial: 0, disagree: 0 },
      { field: 'fact_2', agree: 0, partial: 1, disagree: 0 },
      { field: 'fact_3', agree: 0, partial: 0, disagree: 1 },
      { field: 'fact_4', agree: 0, partial: 0, disagree: 1 },
    ]);
  });

  it('counts key facts stated, partial, missing, contradicted and not judged, per app and in total', () => {
    const zero = { stated: 0, partial: 0, missing: 0, contradicted: 0, not_judged: 0 };
    expect(s.facts.apps).toEqual([
      { slug: 'github', ...zero, stated: 1, partial: 1, missing: 1, contradicted: 1, judge: '' },
      { slug: 'slack', ...zero, not_judged: 1, judge: 'judge failed: all 3 judge votes were malformed' },
      { slug: 'zoom', ...zero, not_judged: 5, judge: 'no guide: timeout after 600 s' },
      { slug: 'twitter', ...zero, not_judged: 5, judge: 'not run: stopped by the spend cap' },
    ]);
    expect(s.facts.total).toEqual({ stated: 1, partial: 1, missing: 1, contradicted: 1, not_judged: 11 });
  });

  it('lists every app, and the reason for each failed run', () => {
    expect(s.apps).toEqual(['github', 'slack', 'zoom', 'twitter']);
    expect(s.failed).toEqual({ zoom: 'timeout after 600 s', twitter: 'not run: stopped by the spend cap' });
  });

  it('has no fields on a report with no eval rows', () => {
    expect(summarize(Report.parse({ ...base, evals: [] })).fields).toEqual([]);
  });
});

describe('headline', () => {
  it('takes the verdict from eval_run.passed and shows date, money spent, retries and split votes', () => {
    expect(headline(run)).toEqual({ verdict: 'Pass', fake: false, note: '', date: '2026-12-08', spent: '6.13 USD', retries: '1', splitVotes: '2', droppedVotes: '1' });
    expect(headline({ ...run, passed: false }).verdict).toBe('Fail');
  });

  it('carries the run note, such as "early round"', () => {
    expect(headline({ ...run, note: 'early round' }).note).toBe('early round');
  });

  it('flags a fake run', () => {
    expect(headline({ ...run, fake: true }).fake).toBe(true);
  });

  it('says No data for everything when there is no eval run', () => {
    expect(headline(undefined)).toEqual({ verdict: 'Not decided yet', fake: false, note: '', date: 'No data', spent: 'No data', retries: 'No data', splitVotes: 'No data', droppedVotes: 'No data' });
  });
});

describe('history', () => {
  const entry = (run_at: string, note: string, passed: boolean, spent_usd: number) => ({ run_at, source: 'x.json', note, checks: run.checks.map((c, i) => ({ ...c, pass: i === 0 })), passed, spent_usd });
  it('lists the runs before the latest, newest first, as date, note, verdict, checks passed and spend', () => {
    const runs = [entry('2026-12-06T12:00:00.000Z', 'early round; re-judge of x.json', false, 0.0203), entry('2026-12-06T12:00:00.000Z', 'early round', false, 3.102), entry('2026-12-06T08:00:00.000Z', '', false, 2.711)];
    expect(history(Report.parse({ ...base, evals: [], runs }))).toEqual([
      { date: '2026-12-06', note: 'early round', verdict: 'Fail', checks: '1 of 2', spent: '3.10 USD', source: 'x.json' },
      { date: '2026-12-06', note: '', verdict: 'Fail', checks: '1 of 2', spent: '2.71 USD', source: 'x.json' },
    ]);
  });
  it('is empty without runs', () => {
    expect(history(Report.parse({ ...base, evals: [] }))).toEqual([]);
  });
});
