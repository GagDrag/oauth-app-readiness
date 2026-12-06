import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { runGuide } from '../agent/run';
import { Guide } from '../shared/guide';
import { type Case, type Judge, type RunOne, runApps } from './harness';

const github = Guide.parse(JSON.parse(readFileSync('data/guides/github.json', 'utf8')));
const generated = (cost: number): Guide => {
  const g = structuredClone(github);
  g.meta = { ...g.meta, badge: 'agent_generated', run: { model: 'm', cost_usd: cost, seconds: 1 } };
  return g;
};
const facts = [{ fact: 'f', why_it_matters: '', source: 'https://example.com' }];
const judge: Judge = async (_, f) => ({ verdicts: f.map(() => ({ verdict: 'stated', sentence: 's' })), cost_usd: 0.001 });
const cases = (n: number): Case[] => Array.from({ length: n }, (_, i) => ({ slug: `app${i}`, expected: github, facts }));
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
    expect(out.apps[0]).toMatchObject({ ok: false, attempts: 2, error: 'boom', rows: [] });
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
    expect(out.apps).toHaveLength(3);
    expect(out.spent_usd).toBeLessThanOrEqual(1.25);
    expect(out.stopped).toContain('app3');
  });

  it('records a case with no data as failed without running it', async () => {
    let calls = 0;
    const out = await runApps([{ slug: 'zoom', error: 'no hand-checked guide' }], {
      maxUsd: 6, runOne: async () => (calls++, generated(0)), judge, now: ticking(), ...quiet,
    });
    expect(out.apps[0]).toMatchObject({ ok: false, error: 'no hand-checked guide', attempts: 0 });
    expect(calls).toBe(0);
  });

  it('drives the runGuide stub in agent/run.ts', async () => {
    const deps = { anthropic: new Anthropic({ apiKey: 'unused' }), fetch, now: Date.now, log: () => {} };
    const out = await runApps(cases(1), { maxUsd: 6, runOne: (q, sink) => runGuide(q, sink, deps), judge, now: Date.now, ...quiet });
    expect(out.apps[0].ok).toBe(true);
    expect(out.apps[0].rows.length).toBe(8);
  }, 20_000);
});
