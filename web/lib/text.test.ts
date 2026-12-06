import { describe, expect, it } from 'vitest';
import { officialSites } from './text';

describe('officialSites', () => {
  it('lists the official domains on one line', () => {
    expect(officialSites(['api.slack.com', 'slack.com'])).toBe('Official sites for this guide: api.slack.com, slack.com');
  });
  it('is empty when there are none', () => {
    expect(officialSites([])).toBe('');
  });
});
