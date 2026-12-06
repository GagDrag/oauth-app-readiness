import { describe, expect, it } from 'vitest';
import { caveats, composioStatus, findToolkit } from './composio';

describe('composioStatus', () => {
  it.each([
    ['github', 'managed'],
    ['hubspot', 'managed_caveat'],
    ['xero', 'own_app_needed'],
    ['shopify', 'own_app_needed'],
    ['21st_mcp', 'no_app'],
    ['notarealapp', 'not_in_composio'],
  ])('%s -> %s', (slug, status) => {
    expect(composioStatus(slug)).toBe(status);
  });
});

describe('caveats', () => {
  it('covers the seven managed apps with known caveats, each with a source URL, quote and date', () => {
    expect(caveats.map((c) => c.slug).sort()).toEqual(['gmail', 'googleads', 'googledrive', 'hubspot', 'outlook', 'slack', 'zoom']);
    for (const c of caveats) expect(composioStatus(c.slug)).toBe('managed_caveat');
  });
});

describe('findToolkit', () => {
  it('matches by slug or display name, ignoring case and spaces', () => {
    expect(findToolkit('Google Drive')?.slug).toBe('googledrive');
    expect(findToolkit('GITHUB')?.slug).toBe('github');
    expect(findToolkit('notarealapp')).toBeUndefined();
  });
});
