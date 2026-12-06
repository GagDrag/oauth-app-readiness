import { describe, expect, it } from 'vitest';
import type { FactVerdict } from './compare';
import { tally } from './judge';

const text = 'Apps need review.\nReview takes two weeks.';
const v = (verdict: FactVerdict['verdict'], sentence = ''): FactVerdict => ({ verdict, sentence });

describe('tally', () => {
  it('takes the majority per fact', () => {
    const out = tally([[v('stated', 'Apps need review.')], [v('stated', 'Apps need review.')], [v('missing')]], text);
    expect(out).toEqual({ verdicts: [v('stated', 'Apps need review.')], split_votes: 0, unmatched: 0 });
  });

  it('counts a three-way split as missing', () => {
    const out = tally([[v('stated', 'Apps need review.')], [v('contradicted', 'Review takes two weeks.')], [v('missing')]], text);
    expect(out).toEqual({ verdicts: [v('missing')], split_votes: 1, unmatched: 0 });
  });

  it('treats a stated or contradicted vote whose sentence is not in the guide as missing', () => {
    const made = v('stated', 'Fact 1 is stated.');
    const out = tally([[made], [made], [v('contradicted', '')]], text);
    expect(out).toEqual({ verdicts: [v('missing')], split_votes: 0, unmatched: 3 });
  });

  it('accepts a matched sentence with stray spaces', () => {
    const out = tally([[v('contradicted', '  Review takes two weeks. ')], [v('contradicted', 'Review takes two weeks.')], [v('stated', 'Apps need review.')]], text);
    expect(out.verdicts[0].verdict).toBe('contradicted');
  });
});
