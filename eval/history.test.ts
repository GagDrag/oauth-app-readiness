import { describe, expect, it } from 'vitest';
import { HAND_CHECKED, type AppResult } from './compare';
import { publishable, type ResultFile, runEntry } from './history';

const apps = (ok = true): AppResult[] =>
  HAND_CHECKED.map((slug) => ({ slug, ok, error: '', attempts: 1, split_votes: 0, tested: 0, seconds_to_guide: 30, cost_usd: 0.2, verified: { n: 8, m: 10 }, rows: [], facts: [] }));
const file = (path: string, over: Partial<ResultFile['result']> = {}): ResultFile => ({
  path,
  result: { run_at: '2026-12-06T10:00:00.000Z', fake: false, finished: true, spent_usd: 3.1, retries: 0, apps: apps(), ...over },
});

describe('publishable', () => {
  it('keeps real, finished, full runs newest first, a re-judge dated by when it was judged', () => {
    const r1 = file('eval/results/2026-12-06.json', { run_at: '2026-12-06T08:00:00.000Z' });
    const r2 = file('eval/results/2026-12-06-2.json', { run_at: '2026-12-06T12:00:00.000Z' });
    const re = file('eval/results/2026-12-06-2-rejudge.json', { run_at: '2026-12-06T12:00:00.000Z', judged_at: '2026-12-07T09:00:00.000Z', rejudge_of: 'eval/results/2026-12-06-2.json' });
    expect(publishable([r1, re, r2]).kept.map((f) => f.path)).toEqual([re.path, r2.path, r1.path]);
  });

  it('leaves out fake runs, unfinished runs and runs that are not the 13 hand-checked apps, and says why', () => {
    const out = publishable([
      file('a.json', { fake: true }),
      file('b.json', { finished: false }),
      file('c.json', { apps: apps().slice(1) }),
      file('d.json', { apps: apps(false) }),
    ]);
    expect(out.kept).toEqual([]);
    expect(out.skipped).toEqual(['a.json: a --fake run', ...['b', 'c', 'd'].map((x) => `${x}.json: not a finished run of the 13 hand-checked apps, each once with a valid guide`)]);
  });
});

describe('runEntry', () => {
  it('gives the date, note, pass table, verdict and spend of a run', () => {
    const e = runEntry(file('eval/results/2026-12-06-2.json', { note: 'early round' }));
    expect(e).toMatchObject({ run_at: '2026-12-06T10:00:00.000Z', source: 'eval/results/2026-12-06-2.json', note: 'early round', passed: false, spent_usd: 3.1 });
    expect(e.checks).toHaveLength(9);
    expect(e.judged_at).toBeUndefined();
  });

  it('names the run a re-judge is of, and counts only the re-judge spend', () => {
    const e = runEntry(file('x-rejudge.json', { note: 'early round', judged_at: '2026-12-07T09:00:00.000Z', rejudge_of: 'eval/results/2026-12-06-2.json', rejudge_usd: 0.02 }));
    expect(e).toMatchObject({ note: 'early round; re-judge of eval/results/2026-12-06-2.json', judged_at: '2026-12-07T09:00:00.000Z', spent_usd: 0.02 });
    expect(runEntry(file('y.json', { rejudge_of: 'z.json', rejudge_usd: 0.01 })).note).toBe('re-judge of z.json');
  });
});
