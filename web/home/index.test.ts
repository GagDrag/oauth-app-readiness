import { describe, expect, it } from 'vitest';
import { filterIndex, groupStarts, libraryMatch, mergeIndex, type GuideRow, type IndexRow, type ListEntry } from './index';

const guides: GuideRow[] = [
  { slug: 'github', app: 'GitHub', badge: 'hand_checked', difficulty: 'self_serve', composio_status: 'managed', verified: { n: 20, m: 28 }, checked_on: '2026-12-06' },
  { slug: 'gmail', app: 'Gmail', badge: 'hand_checked', difficulty: 'heavy_review', composio_status: 'managed_caveat', verified: { n: 5, m: 30 }, checked_on: '2026-12-06' },
  { slug: 'airtable', app: 'Airtable', badge: 'agent_generated', difficulty: 'self_serve', composio_status: 'own_app_needed', verified: { n: 9, m: 12 }, checked_on: '2026-12-07' },
];
const list: ListEntry[] = [
  { rank: 1, slug: 'airtable', app: 'Airtable', composio_status: 'own_app_needed', why: 'popular' },
  { rank: 2, slug: 'asana', app: 'Asana', composio_status: 'managed', why: 'popular' },
  { rank: 3, slug: 'attio', app: 'Attio', composio_status: 'own_app_needed', why: 'CRM' },
];
const rows = mergeIndex(guides, list);

describe('mergeIndex', () => {
  it('lists each guide once and every list entry without a guide as Generate on demand', () => {
    expect(rows.map((r) => r.slug)).toEqual(['airtable', 'github', 'gmail', 'asana', 'attio']);
    expect(rows.find((r) => r.slug === 'asana')).toMatchObject({ guide: 'Generate on demand', difficulty: null, verified: null });
    expect(rows.find((r) => r.slug === 'airtable')!.guide).toBe('Agent-generated');
    expect(rows.find((r) => r.slug === 'github')!.guide).toBe('Hand-checked');
  });
});

describe('filterIndex', () => {
  it('shows everything with no filter', () => {
    expect(filterIndex(rows, { difficulty: '', status: '' })).toHaveLength(5);
  });

  it('filters by difficulty, leaving out apps that have no guide yet', () => {
    expect(filterIndex(rows, { difficulty: 'self_serve', status: '' }).map((r) => r.slug)).toEqual(['airtable', 'github']);
  });

  it('filters by Composio status, including apps that have no guide yet', () => {
    expect(filterIndex(rows, { difficulty: '', status: 'own_app_needed' }).map((r) => r.slug)).toEqual(['airtable', 'attio']);
  });

  it('narrows by the text typed in the search box, in the app name or the slug', () => {
    expect(filterIndex(rows, { difficulty: '', status: '', text: ' GIT ' }).map((r) => r.slug)).toEqual(['github']);
    expect(filterIndex(rows, { difficulty: '', status: '', text: 'a' }).map((r) => r.slug)).toEqual(['airtable', 'gmail', 'asana', 'attio']);
    expect(filterIndex(rows, { difficulty: '', status: '', text: 'pipedrive' })).toEqual([]);
  });

  it('combines both filters', () => {
    expect(filterIndex(rows, { difficulty: 'heavy_review', status: 'managed_caveat' }).map((r) => r.slug)).toEqual(['gmail']);
    expect(filterIndex(rows, { difficulty: 'heavy_review', status: 'managed' })).toEqual([]);
  });
});

describe('libraryMatch', () => {
  const named = mergeIndex([{ ...guides[1], app: 'Gmail (Google)' }, guides[0]], list);
  it('finds a guide by slug, app name or the app name without its bracket, ignoring case and spaces', () => {
    expect(libraryMatch(named, ' gmail ')?.slug).toBe('gmail');
    expect(libraryMatch(named, 'Gmail (Google)')?.slug).toBe('gmail');
    expect(libraryMatch(named, 'GITHUB')?.slug).toBe('github');
  });
  it('never matches a part of a name, an app without a guide, or an empty box', () => {
    expect(libraryMatch(named, 'git')).toBeUndefined();
    expect(libraryMatch(named, 'asana')).toBeUndefined();
    expect(libraryMatch(named, '  ')).toBeUndefined();
  });
});

describe('groupStarts', () => {
  const row = (guide: string, verified = guide !== 'Generate on demand'): IndexRow =>
    ({ slug: guide, app: guide, guide, difficulty: null, composio_status: 'managed', verified: verified ? { n: 1, m: 2 } : null });
  it('breaks only between guides and apps without one while badges are mixed by name', () => {
    const mixed = [row('Agent-generated'), row('Hand-checked'), row('Agent-generated'), row('Generate on demand'), row('Generate on demand')];
    expect(groupStarts(mixed)).toEqual([false, false, false, true, false]);
  });
  it('breaks between each badge group once the guides are grouped by badge', () => {
    const grouped = ['Hand-checked', 'Hand-checked', 'Agent draft', 'Generate on demand'].map((g) => row(g));
    expect(groupStarts(grouped)).toEqual([false, false, true, true]);
  });
});
