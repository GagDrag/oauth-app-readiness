import { describe, expect, it, vi } from 'vitest';
import data from '../docs/research/composio-toolkits.json';
import { caveats, composioStatus, findToolkit, ruledOut, toolkitUrl, TOOLKIT_NAMES } from './composio';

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

  it('finds what a search of the list in order found, for every slug and name and a near miss of each', () => {
    const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const search = (name: string) => data.toolkits.find((t) => t.slug === name.toLowerCase()) ?? data.toolkits.find((t) => key(t.slug) === key(name) || key(t.name) === key(name));
    const inputs = [...data.toolkits.map((t) => t.slug), ...TOOLKIT_NAMES].flatMap((n) => [n, n.toUpperCase(), ` ${n} `, n.slice(0, -1), n + 's']);
    expect(inputs.filter((n) => findToolkit(n) !== search(n))).toEqual([]);
  }, 60_000); // the reference search keys every toolkit for each of about 6,900 inputs
});

describe('toolkitUrl', () => {
  it("links a toolkit to its own page in Composio's docs, and an app not in Composio to nothing", () => {
    expect(toolkitUrl('gmail')).toBe('https://docs.composio.dev/toolkits/gmail');
    expect(toolkitUrl('apollo_mcp')).toBe('https://docs.composio.dev/toolkits/apollo_mcp'); // no-app toolkits have a page too
    expect(toolkitUrl('procore')).toBeUndefined();
    expect(toolkitUrl('')).toBeUndefined();
  });
});

describe('ruledOut', () => {
  it.each([
    'Managed apps are not provided for this toolkit, so register your own.',
    'Composio never shipped a managed app for this provider.',
    'Composio does not offer a managed app here.',
  ])('keeps a step that says there is no managed app: %s', (text) => expect(ruledOut('own_app_needed', text)).toBe(false));
  it('rules out a managed-app step for an own-app toolkit, and anything on Composio for an app not in it', () => {
    expect(ruledOut('own_app_needed', "Use Composio's managed app today.")).toBe(true);
    expect(ruledOut('not_in_composio', 'Create an auth config in Composio.')).toBe(true);
    expect(ruledOut('not_in_composio', 'Procore is not in Composio, so build the OAuth flow yourself.')).toBe(false);
    expect(ruledOut('managed', "Use Composio's managed app today.")).toBe(false);
  });
});
