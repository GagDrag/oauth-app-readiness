import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import batch from '../../data/batch/list.json';
import { didYouMean } from '../../shared/slug';
import { HAND_CHECKED, KNOWN, typo } from '../../shared/known';
import { filterIndex, knownSlug, libraryMatch, mergeIndex, runsLine, scopeLine, SETUP_ATTEMPTS, verifiedNote, type GuideRow, type IndexRow, type ListEntry } from './index';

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

  it('narrows by the text typed in the search box, in the app name or the slug', () => {
    expect(filterIndex(rows, { difficulty: '', status: '', text: ' GIT ' }).map((r) => r.slug)).toEqual(['github']);
    expect(filterIndex(rows, { difficulty: '', status: '', text: 'a' }).map((r) => r.slug)).toEqual(['gmail', 'airtable', 'asana', 'attio']);
    expect(filterIndex(rows, { difficulty: '', status: '', text: 'pipedrive' })).toEqual([]);
  });

  it('shows the app a URL or alias stands for, as the Worker reads it', () => {
    expect(filterIndex(rows, { difficulty: '', status: '', text: 'https://mail.google.com/mail' }).map((r) => r.slug)).toEqual(['gmail']);
    expect(filterIndex(rows, { difficulty: '', status: '', text: 'google' }).map((r) => r.slug)).toEqual(['gmail']);
    expect(filterIndex(rows, { difficulty: '', status: '', text: 'asana.com' }).map((r) => r.slug)).toEqual(['asana']);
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
  it('opens the guide for a URL or alias of a library app, exactly as the Worker maps it', () => {
    for (const q of ['https://gmail.com', 'gmail.com', 'google', 'www.github.com/settings']) expect(libraryMatch(named, q)?.slug, q).toBe(`${q.includes('git') ? 'github' : 'gmail'}`);
    expect(libraryMatch(named, 'asana.com')).toBeUndefined(); // on the list, no guide yet
  });
  it('never matches a part of a name, an app without a guide, or an empty box', () => {
    expect(libraryMatch(named, 'git')).toBeUndefined();
    expect(libraryMatch(named, 'gmai')).toBeUndefined();
    expect(libraryMatch(named, 'asana')).toBeUndefined();
    expect(libraryMatch(named, '  ')).toBeUndefined();
  });
});


describe('scopeLine', () => {
  it('counts the hand-checked guides and agent drafts the API returned, not the list entries without a guide', () => {
    expect(scopeLine(rows, [])).toBe('3 apps: 2 hand-checked guides, 1 agent drafts, and a live agent for any other app.');
    const more = mergeIndex([...guides, { ...guides[2], slug: 'asana', app: 'Asana' }], list);
    expect(scopeLine(more, [])).toMatch(/^4 apps: 2 hand-checked guides, 2 agent drafts,/);
  });
  it('names the setup attempts the constant lists: GitHub, Google and Slack today', () => {
    expect(SETUP_ATTEMPTS).toEqual(['GitHub', 'Google', 'Slack']);
    expect(scopeLine(rows, ['GitHub'])).toBe('3 apps: 2 hand-checked guides, 1 agent drafts, a live agent for any other app, and a real setup attempt on GitHub.');
    expect(scopeLine(rows, [])).not.toContain('setup attempt');
    expect(scopeLine(rows)).toBe(
      '3 apps: 2 hand-checked guides, 1 agent drafts, a live agent for any other app, and real setup attempts on GitHub, Google and Slack.',
    );
  });
});

describe('verifiedNote', () => {
  const v = (n: number, m: number, unreadable?: number | null) => verifiedNote({ verified: { n, m }, unreadable });
  it('names the larger cause when under half the claims are confirmed', () => {
    expect(v(3, 20, 11)).toBe('pages unreadable');
    expect(v(25, 62, 30)).toBe('pages unreadable'); // xero: 30 unreadable, 7 read and not confirmed
    expect(v(0, 28, 2)).toBe('most claims not backed by their source');
    expect(v(12, 31, 5)).toBe('most claims not backed by their source');
  });
  it('says nothing at half or more confirmed, or without the unreadable count (null or absent)', () => {
    expect(v(20, 28, 2)).toBe('');
    expect(v(5, 10, 5)).toBe('');
    expect(v(0, 28)).toBe('');
    expect(v(0, 28, null)).toBe('');
    expect(verifiedNote({ verified: null, unreadable: 3 })).toBe('');
  });
});

describe('typo ("Did you mean")', () => {
  it('knows the hand-checked guides in data/guides and the batch list, and nothing else from the library', () => {
    const files = readdirSync('data/guides').map((f) => (JSON.parse(readFileSync('data/guides/' + f, 'utf8')) as { meta: { slug: string; app: string } }).meta);
    expect(HAND_CHECKED).toEqual(expect.arrayContaining(files.map(({ slug, app }) => ({ slug, app }))));
    expect(HAND_CHECKED).toHaveLength(files.length);
    expect(KNOWN).toEqual([...HAND_CHECKED, ...batch.map(({ slug, app }) => ({ slug, app }))]);
  });

  // The reviewer's probe: once a run kept as "Patreoen" saves a guide, a library made of live guides would ask "Did you
  // mean Patreoen?" of someone who typed Patreon correctly. The question never reads live guides.
  it('a guide saved under a typo by a live run is never suggested', () => {
    expect(didYouMean('Patreon', ['GitHub', 'Patreoen'])).toBe('Patreoen'); // what a live-guide library would do
    const live = mergeIndex([...guides, { ...guides[2], slug: 'patreoen', app: 'Patreoen' }], list);
    expect(live.some((r) => r.app === 'Patreoen')).toBe(true);
    expect(typo('Patreon')).toBeUndefined();
    expect(typo('Githb')).toBe('GitHub');
    expect(typo('Gmial')).toBe('Gmail (Google)');
  });

  it('a suggested name opens its library guide by app name or slug, and a toolkit-only name has none', () => {
    expect(knownSlug('GitHub')).toBe('github');
    expect(knownSlug('Twitter')).toBe('twitter'); // the toolkit's name for X (Twitter)
    expect(knownSlug('Gmail (Google)')).toBe('gmail');
    expect(knownSlug('Asana')).toBe('asana');
    expect(knownSlug('Aircall')).toBeUndefined();
  });
});

describe('runsLine', () => {
  it('says the limit and what is left today, never below 0', () => {
    expect(runsLine({ runs_per_day: 20, runs_left: 17 })).toBe('You can start 20 new guides a day. 17 left today. Library guides are free to open.');
    expect(runsLine({ runs_per_day: 20, runs_left: 0 })).toBe('You can start 20 new guides a day. 0 left today. Library guides are free to open.');
    expect(runsLine({ runs_per_day: 1, runs_left: -2 })).toBe('You can start 1 new guide a day. 0 left today. Library guides are free to open.');
  });
  it('leaves the number out when the count failed, and says nothing while the limit is unknown', () => {
    expect(runsLine({ runs_per_day: 20 })).toBe('You can start 20 new guides a day. Library guides are free to open.');
    for (const s of [null, {}, { runs_left: 3 }]) expect(runsLine(s)).toBe('');
  });
  it('says nothing while generation is paused, numbers or not', () => {
    expect(runsLine({ generation: 'paused', runs_per_day: 20, runs_left: 17 })).toBe('');
    expect(runsLine({ generation: 'open', runs_per_day: 20, runs_left: 17 })).toBe('You can start 20 new guides a day. 17 left today. Library guides are free to open.');
  });
});
