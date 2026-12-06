import { describe, expect, it } from 'vitest';
import { Report } from '../shared/report';

// A report as built before eval_run existed; a fixture, not data/report.json, which holds the real current run.
const old = { updated_on: '2026-12-05', evals: [], hand_checks: [], field_notes: [] };
const evalRun = {
  run_at: '2026-12-08T10:00:00.000Z',
  fake: false,
  apps: 13,
  valid: 13,
  tested: 0,
  median_verified_share: 0.74,
  median_cost_usd: 0.22,
  median_seconds_to_guide: 48.5,
  target_seconds: 90,
  spent_usd: 3.1,
  retries: 1,
  split_votes: 2,
  dropped_votes: 1,
  checks: [{ check: 'Difficulty exact', need: 'at least 10 of 13', got: '11 of 13', pass: true }],
  passed: true,
};

describe('EvalRow.scored', () => {
  it('is optional and false only for rows left out of the score', () => {
    const r = { slug: 'xero', field: 'band_unlimited', expected: 'no expected value', got: 'days', agree: false };
    expect(() => Report.parse({ ...old, evals: [r, { ...r, scored: false }] })).not.toThrow();
  });
});

describe('Report.eval_run', () => {
  it('is optional, so a report without it still parses', () => {
    expect(Report.parse(old).eval_run).toBeUndefined();
  });
  it('carries the run numbers the pass criteria need', () => {
    expect(Report.parse({ ...old, eval_run: evalRun }).eval_run).toEqual(evalRun);
  });
  it('allows null medians when no run finished', () => {
    const none = { ...evalRun, valid: 0, median_verified_share: null, median_cost_usd: null, median_seconds_to_guide: null };
    expect(() => Report.parse({ ...old, eval_run: none })).not.toThrow();
  });
  it('takes an optional note, such as "early round"', () => {
    expect(Report.parse({ ...old, eval_run: { ...evalRun, note: 'early round' } }).eval_run?.note).toBe('early round');
  });
  it('rejects unknown keys and a share above 1', () => {
    expect(() => Report.parse({ ...old, runs: [{ ...entry, extra: 1 }] })).toThrow();
    expect(() => Report.parse({ ...old, eval_run: { ...evalRun, extra: 1 } })).toThrow();
    expect(() => Report.parse({ ...old, eval_run: { ...evalRun, median_verified_share: 74 } })).toThrow();
  });
});

const entry = { run_at: '2026-12-06T10:00:00.000Z', source: 'eval/results/2026-12-06-2.json', note: 'early round', checks: evalRun.checks, passed: false, spent_usd: 3.1 };
describe('Report.runs', () => {
  it('is optional, and holds every published run with its date, note, pass table, verdict and spend', () => {
    expect(Report.parse(old).runs).toBeUndefined();
    const rejudge = { ...entry, judged_at: '2026-12-07T09:00:00.000Z', note: 're-judge of eval/results/2026-12-06-2.json', spent_usd: 0.02 };
    expect(Report.parse({ ...old, runs: [rejudge, entry] }).runs).toEqual([rejudge, entry]);
  });
});
