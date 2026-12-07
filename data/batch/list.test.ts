import { describe, expect, it } from 'vitest';
import toolkits from '../../docs/research/composio-toolkits.json';
import { composioStatus } from '../../shared/composio';
import { normalise } from '../../shared/slug';
import list from './list.json';

// The 13 hand-checked guides and every alias that resolves to one of them (shared/slug.ts).
const handChecked = ['github', 'notion', 'linear', 'shopify', 'xero', 'slack', 'hubspot', 'zoom', 'jira', 'gmail', 'instagram', 'linkedin', 'twitter'];
const aliases = ['confluence', 'atlassian', 'google', 'facebook', 'meta', 'x'];
// Spec section 9 names these categories; the list may add a few more.
const SPEC_CATEGORIES = ['CRM', 'mail', 'calendar', 'docs', 'chat', 'dev tools', 'finance', 'commerce', 'storage', 'support', 'marketing'];
const CATEGORIES = [...SPEC_CATEGORIES, 'project management', 'analytics', 'HR', 'social'];
const count = (s: string, rows = list) => rows.filter((e) => e.composio_status === s).length;

describe('data/batch/list.json', () => {
  it('has 87 entries ranked 1 to 87 in order', () => {
    expect(list).toHaveLength(87);
    expect(list.map((e) => e.rank)).toEqual(Array.from({ length: 87 }, (_, i) => i + 1));
  });

  it('has unique slugs that are all Composio toolkits with OAuth', () => {
    expect(new Set(list.map((e) => e.slug)).size).toBe(87);
    for (const e of list) {
      const t = toolkits.toolkits.find((t) => t.slug === e.slug);
      expect(t, e.slug).toBeDefined();
      expect(t!.auth.some((a) => a.includes('OAUTH')), e.slug).toBe(true);
    }
  });

  it('leaves out the hand-checked apps and their aliases', () => {
    for (const e of list) expect([...handChecked, ...aliases], e.slug).not.toContain(e.slug);
  });

  it('carries the derived Composio status, an app name and a short why', () => {
    for (const e of list) {
      expect(e.composio_status, e.slug).toBe(composioStatus(e.slug));
      expect(e.app.length, e.slug).toBeGreaterThan(0);
      expect(e.why.length, e.slug).toBeGreaterThan(0);
      expect(e.why.length, e.slug).toBeLessThanOrEqual(80);
    }
  });

  it('gives every app a known category and covers every category of spec section 9', () => {
    for (const e of list) expect(CATEGORIES, e.slug).toContain(e.category);
    for (const c of SPEC_CATEGORIES) expect(list.map((e) => e.category), c).toContain(c);
  });

  it('names each app so that normalising the name finds its slug', () => {
    for (const e of list) expect(normalise(e.app), e.app).toMatchObject({ slug: e.slug });
  });

  it('covers every status but not_in_composio in the top 20', () => {
    const top = list.slice(0, 20);
    for (const s of ['managed', 'managed_caveat', 'own_app_needed', 'no_app']) expect(count(s, top), s).toBeGreaterThan(0);
  });

  // Only 3 managed_caveat toolkits are left after the hand-checked ones, so managed and managed_caveat count together.
  it('has at least 10 managed, 10 own_app_needed and 5 no_app', () => {
    expect(count('managed') + count('managed_caveat')).toBeGreaterThanOrEqual(10);
    expect(count('own_app_needed')).toBeGreaterThanOrEqual(10);
    expect(count('no_app')).toBeGreaterThanOrEqual(5);
  });
});

describe('app names', () => {
  it('a run for each listed app names it as the list does, and so does its stored draft', async () => {
    const { readFileSync } = await import('node:fs');
    for (const e of list) {
      expect(normalise(e.slug), e.slug).toMatchObject({ app: e.app });
      expect(JSON.parse(readFileSync(`data/batch/guides/${e.slug}.json`, 'utf8')).meta.app, e.slug).toBe(e.app);
    }
  });
});
