import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { Guide } from '../shared/guide';
import { readFileSync } from 'node:fs';
import type { FactVerdict } from './compare';
import { guideText, makeJudge, tally, verdictSchema, votesOf } from './judge';

const text = 'Apps need a provider review first.\nReview takes about two weeks to finish.';
const v = (verdict: FactVerdict['verdict'], sentence = ''): FactVerdict => ({ verdict, sentence });

describe('tally', () => {
  it('takes the majority per fact', () => {
    const out = tally([[v('stated', 'Apps need a provider review first.')], [v('stated', 'Apps need a provider review first.')], [v('missing')]], text);
    expect(out).toEqual({ verdicts: [v('stated', 'Apps need a provider review first.')], split_votes: 0, unmatched: 0 });
  });

  it('counts a three-way split as missing', () => {
    const out = tally([[v('stated', 'Apps need a provider review first.')], [v('contradicted', 'Review takes about two weeks to finish.')], [v('missing')]], text);
    expect(out).toEqual({ verdicts: [v('missing')], split_votes: 1, unmatched: 0 });
  });

  it('treats a stated or contradicted vote whose sentence is not in the guide as missing', () => {
    const made = v('stated', 'Fact 1 is stated.');
    const out = tally([[made], [made], [v('contradicted', '')]], text);
    expect(out).toEqual({ verdicts: [v('missing')], split_votes: 0, unmatched: 3 });
  });

  it('accepts a matched sentence with stray spaces', () => {
    const out = tally([[v('contradicted', '  Review takes about two weeks to finish. ')], [v('contradicted', 'Review takes about two weeks to finish.')], [v('stated', 'Apps need a provider review first.')]], text);
    expect(out.verdicts[0].verdict).toBe('contradicted');
  });

  it('keeps partial as its own verdict, with the same sentence check', () => {
    expect(tally([[v('partial', 'Apps need a provider review first.')], [v('partial', 'Apps need a provider review first.')], [v('stated', 'Apps need a provider review first.')]], text).verdicts).toEqual([v('partial', 'Apps need a provider review first.')]);
    expect(tally([[v('partial', 'Not in the guide.')], [v('partial', 'Not in the guide.')]], text)).toMatchObject({ verdicts: [v('missing')], unmatched: 2 });
  });

  it('takes the majority of two valid votes, and counts a 1 to 1 split as missing', () => {
    const stated = v('stated', 'Apps need a provider review first.');
    expect(tally([[stated], [stated]], text)).toEqual({ verdicts: [stated], split_votes: 0, unmatched: 0 });
    expect(tally([[stated], [v('missing')]], text)).toEqual({ verdicts: [v('missing')], split_votes: 1, unmatched: 0 });
  });

  it('counts a quote under 20 characters, or one that runs across two lines, as missing', () => {
    expect(tally([[v('stated', 'Apps need a')], [v('stated', 'Apps need a')]], text)).toMatchObject({ verdicts: [v('missing')], unmatched: 2 });
    const across = 'review first.\nReview takes';
    expect(text.includes(across)).toBe(true);
    expect(tally([[v('stated', across)], [v('stated', across)]], text)).toMatchObject({ verdicts: [v('missing')], unmatched: 2 });
  });
});

describe('verdictSchema', () => {
  const one = { verdict: 'stated', sentence: 's' };
  it('wants exactly one verdict per fact, keyed by fact number', () => {
    const s = verdictSchema(3);
    expect(s.safeParse({ fact_1: one, fact_2: one, fact_3: one }).success).toBe(true);
    expect(s.safeParse({ fact_1: one, fact_2: one }).success).toBe(false);
    expect(s.safeParse({ fact_1: one, fact_2: one, fact_3: one, fact_4: one }).success).toBe(false);
    expect(s.safeParse({ fact_1: one, fact_2: one, fact_3: { verdict: 'maybe', sentence: '' } }).success).toBe(false);
  });
});

describe('votesOf', () => {
  const one = (verdict: string) => ({ verdict, sentence: '' });
  it('reads a vote in fact order', () => {
    expect(votesOf({ fact_2: one('missing'), fact_1: one('partial') }, 2)).toEqual([v('partial'), v('missing')]);
  });
  it('gives null for a vote with the wrong keys or no output', () => {
    expect(votesOf({ fact_1: one('stated'), fact_2: one('stated'), fact_6: one('stated') }, 2)).toBeNull();
    expect(votesOf({ fact_1: one('stated') }, 2)).toBeNull();
    expect(votesOf(null, 2)).toBeNull();
  });
});

describe('makeJudge', () => {
  const guide = Guide.parse(JSON.parse(readFileSync('data/guides/github.json', 'utf8')));
  const sentence = guideText(guide).split('\n')[0];
  const facts = [1, 2].map((i) => ({ fact: `fact ${i}`, why_it_matters: '', source: 'https://example.com' }));
  const usage = { input_tokens: 10_000, output_tokens: 1_000 };
  const good = { fact_1: { verdict: 'stated', sentence }, fact_2: { verdict: 'missing', sentence: '' } };
  // Each call takes the next answer: an object is a returned message, an Error is a rejected call.
  const fakeApi = (answers: unknown[]) => {
    let i = 0;
    const parse = async () => {
      const a = answers[i++];
      if (a instanceof Error) throw a;
      return { usage, stop_reason: 'end_turn', parsed_output: a };
    };
    return { messages: { parse } } as unknown as Anthropic;
  };
  const logs: string[] = [];
  const log = (m: string) => logs.push(m);

  it('drops a malformed vote and takes the majority of the valid ones', async () => {
    const judge = makeJudge(fakeApi([good, { ...good, fact_6: good.fact_1 }, good]), log);
    const out = await judge(guide, facts);
    expect(out.verdicts).toEqual([v('stated', sentence), v('missing')]);
    expect(out.split_votes).toBe(0);
    expect(out.cost_usd).toBeCloseTo(3 * (10_000 * 0.1 + 1_000 * 0.5) / 1e6);
    expect(out.dropped_votes).toBe(1);
    expect(logs.some((m) => m.includes('dropped 1'))).toBe(true);
  });

  it('drops a call that failed', async () => {
    const judge = makeJudge(fakeApi([new Error('overloaded'), good, good]), log);
    expect((await judge(guide, facts)).verdicts).toEqual([v('stated', sentence), v('missing')]);
  });

  it('throws, with the spend and the dropped votes, when every vote is malformed', async () => {
    const judge = makeJudge(fakeApi([{ fact_1: good.fact_1 }, new Error('overloaded'), null]), log);
    const err = await judge(guide, facts).catch((e) => e);
    expect(err.message).toContain('only 0 of 3 judge votes were valid');
    expect(err.cost_usd).toBeCloseTo(2 * (10_000 * 0.1 + 1_000 * 0.5) / 1e6);
    expect(err.dropped_votes).toBe(3);
  });

  it('throws when only one vote is valid: a fact needs at least two valid votes', async () => {
    const judge = makeJudge(fakeApi([good, new Error('overloaded'), { fact_1: good.fact_1 }]), log);
    const err = await judge(guide, facts).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toContain('only 1 of 3 judge votes were valid');
    expect(err.dropped_votes).toBe(2);
  });
});
