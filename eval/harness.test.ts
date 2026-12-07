import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Guide, claimsOf } from '../shared/guide';
import type { AppResult } from './compare';
import { type Case, type Judge, type RunOne, rejudgeApps, runApps } from './harness';

const github = Guide.parse(JSON.parse(readFileSync('data/guides/github.json', 'utf8')));
const generated = (cost: number): Guide => {
  const g = structuredClone(github);
  g.meta = { ...g.meta, badge: 'agent_generated', run: { model: 'm', cost_usd: cost, seconds: 1 } };
  // An agent guide never holds tested (ADR 0004): drop the field-note claims the hand-checked guide has.
  for (const { claim } of claimsOf(g)) if (claim.level === 'tested') Object.assign(claim, { level: 'unverified', sources: [], verify: 'no_source' });
  // Nor a card sentence: only hand-checked guides carry one.
  for (const t of g.body.tracks) for (const s of Object.values(t.stages)) delete s.time.card;
  return g;
};
const facts = [{ fact: 'f', why_it_matters: '', source: 'https://example.com' }];
const judge: Judge = async (_, f) => ({ verdicts: f.map(() => ({ verdict: 'stated', quotes: ['s'] })), cost_usd: 0.001, split_votes: 0, dropped_votes: 0 });
const cases = (n: number): Case[] => Array.from({ length: n }, () => ({ slug: 'github', expected: github, facts }));
const quiet = { log: () => {} };

// A clock that moves 10 s on each read.
const ticking = () => {
  let t = 0;
  return () => (t += 10_000);
};

describe('runApps', () => {
  it('runs each app once, compares it and records the time until the guide event', async () => {
    const runOne: RunOne = async (_, sink) => {
      await sink({ type: 'guide', guide: generated(0.2) });
      return generated(0.2);
    };
    const out = await runApps(cases(2), { maxUsd: 6, runOne, judge, now: ticking(), ...quiet });
    expect(out.apps.map((a) => [a.ok, a.attempts, a.seconds_to_guide, a.cost_usd])).toEqual([
      [true, 1, 10, 0.2],
      [true, 1, 10, 0.2],
    ]);
    expect(out.apps[0].rows.every((r) => r.agree)).toBe(true);
    expect(out.spent_usd).toBeCloseTo(0.402);
  });

  it('retries only one failed run in the whole eval', async () => {
    let calls = 0;
    const runOne: RunOne = async () => {
      calls++;
      throw new Error('boom');
    };
    const out = await runApps(cases(2), { maxUsd: 6, runOne, judge, now: ticking(), ...quiet });
    expect(out.apps.map((a) => [a.ok, a.attempts])).toEqual([
      [false, 2],
      [false, 1],
    ]);
    expect(calls).toBe(3);
    expect(out.retries).toBe(1);
  });

  it('retries a failed app once', async () => {
    let calls = 0;
    const runOne: RunOne = async () => {
      if (++calls === 1) throw new Error('boom');
      return generated(0.2);
    };
    const out = await runApps(cases(1), { maxUsd: 6, runOne, judge, now: ticking(), ...quiet });
    expect(out.apps[0]).toMatchObject({ ok: true, attempts: 2 });
    expect(calls).toBe(2);
  });

  it('gives up after the retry and keeps the error', async () => {
    const runOne: RunOne = async () => {
      throw new Error('boom');
    };
    const out = await runApps(cases(1), { maxUsd: 6, runOne, judge, now: ticking(), ...quiet });
    expect(out.apps[0]).toMatchObject({ ok: false, attempts: 2, error: 'boom' });
    expect(out.apps[0].rows).toEqual([{ slug: 'github', field: 'run', expected: 'valid guide', got: 'boom', agree: false }]);
  });

  it('counts a guide that fails the schema as a failed run', async () => {
    const tested = generated(0.2);
    tested.body.summary = { ...tested.body.summary, level: 'tested' };
    const out = await runApps(cases(1), { maxUsd: 6, runOne: async () => tested, judge, now: ticking(), ...quiet });
    expect(out.apps[0].ok).toBe(false);
    expect(out.apps[0].error).toContain('invalid guide');
  });

  it('stops before the next run would cross --max-usd', async () => {
    const runOne: RunOne = async (_, sink) => {
      await sink({ type: 'done', slug: 'x', cost_usd: 0.4, seconds: 1, verified: { n: 1, m: 2 } });
      return generated(0.4);
    };
    const out = await runApps(cases(5), { maxUsd: 1.25, runOne, judge, now: ticking(), ...quiet });
    // The next run is reserved at 0.60 USD at least (spec section 7), so a third 0.40 run does not start.
    expect(out.apps).toHaveLength(2);
    expect(out.spent_usd).toBeLessThanOrEqual(1.25);
    expect(out.stopped).toContain('Stopped before github');
  });

  it('records a case with no data as failed without running it', async () => {
    let calls = 0;
    const out = await runApps([{ slug: 'zoom', error: 'no hand-checked guide' }], {
      maxUsd: 6, runOne: async () => (calls++, generated(0)), judge, now: ticking(), ...quiet,
    });
    expect(out.apps[0]).toMatchObject({ ok: false, error: 'no hand-checked guide', attempts: 0 });
    expect(calls).toBe(0);
  });

  it('retries a failing judge without rerunning the agent', async () => {
    let runs = 0;
    let judged = 0;
    const flaky: Judge = async (g, f) => {
      if (++judged === 1) throw Object.assign(new Error('refusal'), { cost_usd: 0.01 });
      return judge(g, f);
    };
    const out = await runApps(cases(1), { maxUsd: 6, runOne: async () => (runs++, generated(0.2)), judge: flaky, now: ticking(), ...quiet });
    expect([runs, judged]).toEqual([1, 2]);
    expect(out.apps[0]).toMatchObject({ ok: true, error: '' });
    expect(out.spent_usd).toBeCloseTo(0.211);
  });

  it('keeps a valid guide valid when the judge fails three times', async () => {
    let runs = 0;
    const broken: Judge = async () => {
      throw new Error('max_tokens');
    };
    const out = await runApps(cases(1), { maxUsd: 6, runOne: async () => (runs++, generated(0.2)), judge: broken, now: ticking(), ...quiet });
    expect(runs).toBe(1);
    expect(out.apps[0]).toMatchObject({ ok: true, error: 'judge failed: max_tokens' });
    expect(out.apps[0].facts).toEqual([]);
    expect(out.apps[0].rows.find((r) => r.field === 'judge')).toMatchObject({ got: 'judge failed: max_tokens', agree: false, scored: false });
    expect(out.apps[0].rows.find((r) => r.field === 'fact_1')).toMatchObject({ got: 'not judged', agree: false, scored: false });
  });

  it('fails an attempt that returns a hand-checked guide', async () => {
    const out = await runApps(cases(1), { maxUsd: 6, runOne: async () => github, judge, now: ticking(), ...quiet });
    expect(out.apps[0].ok).toBe(false);
    expect(out.apps[0].error).toContain('agent_generated');
  });

  it('fails an attempt whose guide is for another app', async () => {
    const other = generated(0.2);
    other.meta.slug = 'notion';
    const out = await runApps(cases(1), { maxUsd: 6, runOne: async () => other, judge, now: ticking(), ...quiet });
    expect(out.apps[0].error).toContain('notion');
  });

  it.each(['https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/github', 'https://github.com/GagDrag/oauth-app-readiness/blob/main/data/guides/github.json'])(
    'fails an attempt that cites our own work: %s',
    async (url) => {
      const leaked = generated(0.2);
      leaked.body.summary = { ...leaked.body.summary, level: 'community', sources: [{ url, quote: '' }], verify: 'pending' };
      const out = await runApps(cases(1), { maxUsd: 6, runOne: async () => leaked, judge, now: ticking(), ...quiet });
      expect(out.apps[0].ok).toBe(false);
      expect(out.apps[0].error).toContain('cites our own');
    },
  );

  it('reports every finished app as it goes', async () => {
    const seen: number[] = [];
    await runApps(cases(3), { maxUsd: 6, runOne: async () => generated(0.1), judge, now: ticking(), ...quiet, onApp: (apps) => seen.push(apps.length) });
    expect(seen).toEqual([1, 2, 3]);
  });

  it('adds up the dropped votes of every judge call, failed ones included', async () => {
    let n = 0;
    const dropping: Judge = async (g, f) => {
      if (++n === 1) throw Object.assign(new Error('only 1 of 3 judge votes were valid'), { cost_usd: 0.01, dropped_votes: 2 });
      return { ...(await judge(g, f)), dropped_votes: 1 };
    };
    const out = await runApps(cases(1), { maxUsd: 6, runOne: async () => generated(0.1), judge: dropping, now: ticking(), ...quiet });
    expect(out.apps[0].dropped_votes).toBe(3);
  });

  it('adds up split votes from the judge', async () => {
    const split: Judge = async (g, f) => ({ ...(await judge(g, f)), split_votes: 1 });
    const out = await runApps(cases(2), { maxUsd: 6, runOne: async () => generated(0.1), judge: split, now: ticking(), ...quiet });
    expect(out.apps.map((a) => a.split_votes)).toEqual([1, 1]);
  });
});

describe('rejudgeApps', () => {
  const run = async () => (await runApps(cases(1), { maxUsd: 6, runOne: async () => generated(0.2), judge: async () => { throw new Error('6 verdicts'); }, now: ticking(), ...quiet })).apps;
  const saved = () => ({ guide: generated(0.2), facts, expected: github });

  it('judges the saved guide again and replaces only the fact rows and the judge row', async () => {
    const before = await run();
    const out = await rejudgeApps(before, saved, { maxUsd: 1, judge, ...quiet });
    const [a] = out.apps;
    expect(a).toMatchObject({ ok: true, error: '', facts: [{ verdict: 'stated', quotes: ['s'] }], seconds_to_guide: before[0].seconds_to_guide, cost_usd: 0.2 });
    expect(a.rows.find((r) => r.field === 'judge')).toBeUndefined();
    expect(a.rows.find((r) => r.field === 'fact_1')).toMatchObject({ got: 'stated', agree: true });
    expect(a.rows.filter((r) => !r.field.startsWith('fact_'))).toEqual(before[0].rows.filter((r) => !r.field.startsWith('fact_') && r.field !== 'judge'));
    expect(out.spent_usd).toBeCloseTo(0.001);
  });

  it('keeps failed runs as they are, without loading or judging them', async () => {
    const failedApp: AppResult = { slug: 'zoom', ok: false, error: 'boom', attempts: 2, split_votes: 0, dropped_votes: 0, tested: 0, seconds_to_guide: 0, cost_usd: 0, verified: { n: 0, m: 0 }, rows: [], facts: [] };
    let judged = 0;
    const out = await rejudgeApps([failedApp], () => { throw new Error('no guide'); }, { maxUsd: 1, judge: async (g, f) => (judged++, judge(g, f)), ...quiet });
    expect(out.apps).toEqual([failedApp]);
    expect(judged).toBe(0);
  });

  it('reports a judge that fails again in its own row', async () => {
    const out = await rejudgeApps(await run(), saved, { maxUsd: 1, judge: async () => { throw Object.assign(new Error('all 3 judge votes were malformed'), { cost_usd: 0.01 }); }, ...quiet });
    expect(out.apps[0].error).toBe('judge failed: all 3 judge votes were malformed');
    expect(out.apps[0].rows.filter((r) => r.field === 'judge')).toHaveLength(1);
    expect(out.spent_usd).toBeCloseTo(0.03);
  });

  it('refuses, before any judge call, a saved guide that is not the agent guide of this run', async () => {
    let judged = 0;
    const counting: Judge = async (g, f) => (judged++, judge(g, f));
    const before = await run();
    await expect(rejudgeApps(before, () => ({ guide: github, facts, expected: github }), { maxUsd: 1, judge: counting, ...quiet })).rejects.toThrow('agent_generated');
    const other = generated(0.2);
    other.body.tracks[0].difficulty = github.body.tracks[0].difficulty === 'partner_gated' ? 'self_serve' : 'partner_gated';
    await expect(rejudgeApps(before, () => ({ guide: other, facts, expected: github }), { maxUsd: 1, judge: counting, ...quiet })).rejects.toThrow('github: the saved guide gives other rows than the run (difficulty)');
    expect(judged).toBe(0);
  });

  it('keeps a reserve, so a cap below it judges nothing', async () => {
    const out = await rejudgeApps(await run(), saved, { maxUsd: 0.005, judge, ...quiet });
    expect(out.apps).toEqual([]);
    expect(out.stopped).toContain('Stopped before github');
  });

  it('stops before the next app would cross the cap', async () => {
    const two = [...(await run()), ...(await run())];
    const dear: Judge = async (g, f) => ({ ...(await judge(g, f)), cost_usd: 0.2 });
    const out = await rejudgeApps(two, saved, { maxUsd: 0.3, judge: dear, ...quiet });
    expect(out.apps).toHaveLength(1);
    expect(out.stopped).toContain('Stopped before github');
  });
});
