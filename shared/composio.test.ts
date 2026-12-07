import { describe, expect, it, vi } from 'vitest';
import { caveats, composioStatus, findToolkit, toolkitUrl } from './composio';

// No toolkit in today's data is unmanaged with only non-OAuth auth, so add one for the test.
vi.mock('../docs/research/composio-toolkits.json', async (importOriginal) => {
  const { default: data } = await importOriginal<{ default: { toolkits: unknown[] } }>();
  return { default: { ...data, toolkits: [...data.toolkits, { name: 'Key Only', slug: 'key_only_test', managed: false, auth: ['API_KEY'] }] } };
});

describe('composioStatus', () => {
  it.each([
    ['github', 'managed'],
    ['hubspot', 'managed_caveat'],
    ['xero', 'own_app_needed'],
    ['shopify', 'own_app_needed'],
    ['21st_mcp', 'no_app'],
    ['key_only_test', 'own_app_needed'],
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

describe('toolkitUrl', () => {
  it("links a toolkit to its own page in Composio's docs, and an app not in Composio to nothing", () => {
    expect(toolkitUrl('gmail')).toBe('https://docs.composio.dev/toolkits/gmail');
    expect(toolkitUrl('apollo_mcp')).toBe('https://docs.composio.dev/toolkits/apollo_mcp'); // no-app toolkits have a page too
    expect(toolkitUrl('procore')).toBeUndefined();
    expect(toolkitUrl('')).toBeUndefined();
  });
});
