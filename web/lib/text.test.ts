import { describe, expect, it } from 'vitest';
import { firstSentence, officialSites } from './text';

describe('officialSites', () => {
  it('lists the official domains on one line', () => {
    expect(officialSites(['api.slack.com', 'slack.com'])).toBe('Official sites for this guide: api.slack.com, slack.com');
  });
  it('is empty when there are none', () => {
    expect(officialSites([])).toBe('');
  });
});

describe('firstSentence', () => {
  it('takes the first whole sentence when it fits, else nothing', () => {
    expect(firstSentence('Review takes weeks. Then it is done.', 40)).toBe('Review takes weeks.');
    expect(firstSentence('Review takes weeks. Then it is done.', 10)).toBe('');
    expect(firstSentence('One sentence, no stop', 40)).toBe('One sentence, no stop');
  });
  it('does not end a sentence inside a number, a URL or a lower-case abbreviation', () => {
    expect(firstSentence('Use v1.2 of api.example.com now. Next.', 80)).toBe('Use v1.2 of api.example.com now.');
    expect(firstSentence('U.S. law applies here. Next.', 80)).toBe('U.S. law applies here.');
  });
});
