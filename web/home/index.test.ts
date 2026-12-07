import { describe, expect, it } from 'vitest';
import { filterIndex, mergeIndex, type GuideRow, type ListEntry } from './index';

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
  it('lists hand-checked guides, then agent drafts, then every list entry without a guide as Generate on demand', () => {
    expect(rows.map((r) => r.slug)).toEqual(['github', 'gmail', 'airtable', 'asana', 'attio']);
    expect(rows.map((r) => r.badge)).toEqual(['hand_checked', 'hand_checked', 'agent_generated', null, null]);
    expect(rows.find((r) => r.slug === 'asana')).toMatchObject({ guide: 'Generate on demand', difficulty: null, verified: null });
    expect(rows.find((r) => r.slug === 'airtable')!.verified).toEqual({ n: 9, m: 12 });
    expect(rows.find((r) => r.slug === 'airtable')!.guide).toBe('Agent draft, not hand-checked');
    expect(rows.find((r) => r.slug === 'github')!.guide).toBe('Hand-checked');
  });
});

describe('filterIndex', () => {
  it('shows everything with no filter', () => {
    expect(filterIndex(rows, { difficulty: '', status: '' })).toHaveLength(5);
  });

  it('filters by difficulty, leaving out apps that have no guide yet', () => {
    expect(filterIndex(rows, { difficulty: 'self_serve', status: '' }).map((r) => r.slug)).toEqual(['github', 'airtable']);
  });

  it('filters by Composio status, including apps that have no guide yet', () => {
    expect(filterIndex(rows, { difficulty: '', status: 'own_app_needed' }).map((r) => r.slug)).toEqual(['airtable', 'attio']);
  });

  it('combines both filters', () => {
    expect(filterIndex(rows, { difficulty: 'heavy_review', status: 'managed_caveat' }).map((r) => r.slug)).toEqual(['gmail']);
    expect(filterIndex(rows, { difficulty: 'heavy_review', status: 'managed' })).toEqual([]);
  });
});
