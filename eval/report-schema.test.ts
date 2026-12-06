import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Report } from '../shared/report';

const old = JSON.parse(readFileSync('data/report.json', 'utf8'));
const evalRun = {
  run_at: '2026-12-08T10:00:00.000Z',
  fake: false,
  apps: 13,
  valid: 13,
  tested: 0,
  median_verified_share: 0.74,
  median_cost_usd: 0.22,
  median_seconds_to_guide: 48.5,
  target_seconds: 150,
  spent_usd: 3.1,
};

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
  it('rejects unknown keys and a share above 1', () => {
    expect(() => Report.parse({ ...old, eval_run: { ...evalRun, extra: 1 } })).toThrow();
    expect(() => Report.parse({ ...old, eval_run: { ...evalRun, median_verified_share: 74 } })).toThrow();
  });
});
