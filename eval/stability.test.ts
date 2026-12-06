import { describe, expect, it } from 'vitest';
import type { AppResult, FactVerdict } from './compare';
import { flips } from './stability';

const app = (slug: string, verdicts: FactVerdict['verdict'][], ok = true): AppResult => ({
  slug, ok, error: '', attempts: 1, split_votes: 0, dropped_votes: 0, tested: 0, seconds_to_guide: 1, cost_usd: 0, verified: { n: 0, m: 0 }, rows: [],
  facts: verdicts.map((verdict) => ({ verdict, sentence: '' })),
});

describe('flips', () => {
  it('lists each fact whose verdict differs between two judgings of the same guides', () => {
    const a = [app('linear', ['stated', 'missing', 'missing']), app('jira', ['partial', 'stated', 'missing'])];
    const b = [app('jira', ['partial', 'stated', 'contradicted']), app('linear', ['stated', 'partial', 'missing'])];
    expect(flips(a, b)).toEqual(['linear fact_2: missing -> partial', 'jira fact_3: missing -> contradicted']);
  });

  it('counts a fact judged once and not judged the other time as a flip, and skips apps with no guide', () => {
    const a = [app('xero', ['stated']), app('zoom', [], false)];
    const b = [app('xero', []), app('zoom', [], false)];
    expect(flips(a, b)).toEqual(['xero fact_1: stated -> not judged']);
  });
});
