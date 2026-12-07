import { describe, expect, it } from 'vitest';
import { HAND_CHECKED, type AppResult } from './compare';
import { evalRows, publishable, type ResultFile, runEntry } from './history';

const apps = (ok = true): AppResult[] =>
  HAND_CHECKED.map((slug) => ({ slug, ok, error: '', attempts: 1, split_votes: 0, dropped_votes: 0, tested: 0, seconds_to_guide: 30, cost_usd: 0.2, verified: { n: 8, m: 10 }, rows: [], facts: [] }));
const file = (path: string, over: Partial<ResultFile['result']> = {}): ResultFile => ({
  path,
  result: { run_at: '2026-12-06T10:00:00.000Z', fake: false, finished: true, max_usd: 6, spent_usd: 3.1, retries: 0, apps: apps(), ...over },
});

describe('publishable', () => {
  it('keeps real, finished, full runs newest first, a re-judge dated by when it was judged', () => {
    const r1 = file('eval/results/2026-12-06.json', { run_at: '2026-12-06T08:00:00.000Z' });
    const r2 = file('eval/results/2026-12-06-2.json', { run_at: '2026-12-06T12:00:00.000Z' });
    const re = file('eval/results/2026-12-06-2-rejudge.json', { run_at: '2026-12-06T12:00:00.000Z', judged_at: '2026-12-07T09:00:00.000Z', rejudge_of: 'eval/results/2026-12-06-2.json' });
    expect(publishable([r1, re, r2]).kept.map((f) => f.path)).toEqual([re.path, r2.path, r1.path]);
  });

  it('leaves out fake runs, unfinished runs and runs that do not hold each of the 13 hand-checked apps once, and says why', () => {
    const twice = apps();
    twice[12] = { ...twice[0] };
    const out = publishable([
      file('a.json', { fake: true }),
      file('b.json', { finished: false }),
      file('c.json', { apps: apps().slice(1) }),
      file('d.json', { apps: twice }),
    ]);
    expect(out.kept).toEqual([]);
    expect(out.skipped).toEqual(['a.json: a --fake run', 'b.json: not finished', ...['c', 'd'].map((x) => `${x}.json: does not hold each of the 13 hand-checked apps once`)]);
  });

  it('keeps a finished run whose apps failed: it is a FAIL, and it is shown', () => {
    expect(publishable([file('e.json', { apps: apps(false) })]).kept.map((f) => f.path)).toEqual(['e.json']);
  });

  it('keeps a real run the spend cap stopped early, as the newest, without hiding the older complete runs', () => {
    const stopped = file('run3.json', { run_at: '2026-12-20T08:00:00.000Z', apps: apps().slice(0, 12), stopped: 'Stopped before twitter: 3.61 USD spent, the next run may cost 0.60, the cap is 4.' });
    const older = file('run2.json', { run_at: '2026-12-06T08:00:00.000Z' });
    expect(publishable([older, stopped])).toEqual({ kept: [stopped, older], skipped: [] });
  });

  it('leaves out a stopped --apps subset run and a stopped run with no apps', () => {
    const subset = file('s.json', { requested: ['github', 'notion', 'linear'], apps: apps().slice(0, 2), stopped: 'Stopped before linear.' });
    const none = file('n.json', { requested: HAND_CHECKED, apps: [], stopped: 'Stopped before github.' });
    const why = 'does not hold each of the 13 hand-checked apps once';
    expect(publishable([subset, none])).toEqual({ kept: [], skipped: [`s.json: ${why}`, `n.json: ${why}`] });
  });

  it('keeps a stopped run written before requested only when its apps are the first hand-checked apps in order', () => {
    const prefix = file('p.json', { apps: apps().slice(0, 12), stopped: 'Stopped before twitter.' });
    const shuffled = file('q.json', { apps: apps().slice(1, 13), stopped: 'Stopped.' });
    expect(publishable([prefix, shuffled]).kept.map((f) => f.path)).toEqual(['p.json']);
  });

  it('still leaves out a fake run, even one the spend cap stopped', () => {
    const fake = file('f.json', { fake: true, apps: apps().slice(0, 12), stopped: 'Stopped before twitter.' });
    expect(publishable([fake])).toEqual({ kept: [], skipped: ['f.json: a --fake run'] });
  });

  it('puts a newer run before a later re-judge of an older run', () => {
    const r3 = file('run3.json', { run_at: '2026-12-20T08:00:00.000Z' });
    const r1 = file('run1.json', { run_at: '2026-12-06T08:00:00.000Z' });
    const re1 = file('run1-rejudge.json', { run_at: '2026-12-06T08:00:00.000Z', judged_at: '2026-12-21T09:00:00.000Z', rejudge_of: 'run1.json' });
    const re1b = file('run1-rejudge-2.json', { run_at: '2026-12-06T08:00:00.000Z', judged_at: '2026-12-22T09:00:00.000Z', rejudge_of: 'run1.json' });
    expect(publishable([r1, re1, r3, re1b]).kept.map((f) => f.path)).toEqual(['run3.json', 'run1-rejudge-2.json', 'run1-rejudge.json', 'run1.json']);
  });
});

describe('runEntry', () => {
  it('marks a run stopped by the spend cap as FAIL and names the stop in its note', () => {
    const pass = [{ check: 'Difficulty exact', need: 'at least 10 of 13', got: '11 of 13', pass: true }];
    const e = runEntry(file('run3.json', { note: 'final run', apps: apps().slice(0, 12), pass, stopped: 'Stopped before twitter.' }));
    expect(e).toMatchObject({ passed: false, note: 'final run; stopped by the spend cap after 12 of 13 apps' });
  });

  it('gives the date, note, pass table, verdict and spend of a run', () => {
    const e = runEntry(file('eval/results/2026-12-06-2.json', { note: 'early round' }));
    expect(e).toMatchObject({ run_at: '2026-12-06T10:00:00.000Z', source: 'eval/results/2026-12-06-2.json', note: 'early round', passed: false, spent_usd: 3.1 });
    expect(e.checks).toHaveLength(9);
    expect(e.judged_at).toBeUndefined();
  });

  it('names the agent the run measured first, from eval/results/agents.json', () => {
    const agent = { file: 'a.json', agent: 'PR #42 candidate', commit: 'c1f2e21', live: false };
    expect(runEntry(file('a.json', { note: 'hybrid' }), agent).note).toBe('agent: PR #42 candidate at c1f2e21, not on main when it ran; hybrid');
    expect(runEntry(file('a.json', { note: 'branch at c1f2e21' }), agent).note).toBe('agent: PR #42 candidate, not on main when it ran; branch at c1f2e21'); // one commit name per run
    expect(runEntry(file('b.json', {}), { ...agent, agent: "main's agent", live: true }).note).toBe("agent: main's agent at c1f2e21, main's (live) agent at the time");
  });

  it('takes the pass table saved in the result file when there is one', () => {
    const pass = [{ check: 'Difficulty exact', need: 'at least 10 of 13', got: '11 of 13', pass: true }];
    expect(runEntry(file('p.json', { pass }))).toMatchObject({ checks: pass, passed: true });
  });

  it('names the run a re-judge is of, and counts only the re-judge spend', () => {
    const e = runEntry(file('x-rejudge.json', { note: 'early round', judged_at: '2026-12-07T09:00:00.000Z', rejudge_of: 'eval/results/2026-12-06-2.json', rejudge_usd: 0.02 }));
    expect(e).toMatchObject({ note: 'early round; re-judge of eval/results/2026-12-06-2.json by claude-haiku-5-5', judged_at: '2026-12-07T09:00:00.000Z', spent_usd: 0.02 });
    expect(runEntry(file('y.json', { rejudge_of: 'z.json', rejudge_usd: 0.01 })).note).toBe('re-judge of z.json by claude-haiku-5-5'); // no judge_model: written before Sonnet
    expect(runEntry(file('w.json', { rejudge_of: 'z.json', judge_model: 'claude-sonnet-5-5' })).note).toBe('re-judge of z.json by claude-sonnet-5-5');
  });

  it('adds how a capped judging was completed to the note, so /report shows it', () => {
    const completed = 'linkedin and twitter judged in a second call';
    expect(runEntry(file('v.json', { note: 'early round', rejudge_of: 'z.json', judge_model: 'claude-sonnet-5-5', completed })).note).toBe(
      'early round; re-judge of z.json by claude-sonnet-5-5; linkedin and twitter judged in a second call',
    );
  });
});

describe('evalRows', () => {
  it('adds a not-run row for each hand-checked app a stopped run never reached', () => {
    const rows = evalRows(file('run3.json', { apps: apps().slice(0, 12), stopped: 'Stopped before twitter.' }).result);
    expect(rows).toEqual([{ slug: 'twitter', field: 'run', expected: 'valid guide', got: 'not run: stopped by the spend cap', agree: false }]);
  });
});
