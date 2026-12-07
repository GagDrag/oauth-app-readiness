// The library index: guides from GET /api/guides merged with the batch list (spec section 9).
import batch from '../../data/batch/list.json';
import type { Guide, Status } from '../../shared/guide';
import { didYouMean, normalise } from '../../shared/slug';
import { BADGE_LABEL } from '../lib/labels';

type Difficulty = Guide['body']['tracks'][number]['difficulty'];
export type GuideRow = {
  slug: string;
  app: string;
  badge: Guide['meta']['badge'];
  difficulty: Difficulty;
  composio_status: Status;
  verified: { n: number; m: number };
  checked_on: string;
  unreadable?: number | null; // claims marked "could not re-check", counted as n and m are; optional until the API sends it
};
export type ListEntry = { rank: number; slug: string; app: string; composio_status: Status; why: string };
export type IndexRow = {
  slug: string;
  app: string;
  guide: string;
  difficulty: Difficulty | null;
  composio_status: Status;
  verified: { n: number; m: number } | null;
  unreadable?: number | null;
  badge: Guide['meta']['badge'] | null; // null: on the list, no guide yet
};

/** Hand-checked guides, then agent drafts, each by app name; then list entries that have no guide yet, in priority order. */
export function mergeIndex(guides: GuideRow[], list: ListEntry[]): IndexRow[] {
  const have = new Set(guides.map((g) => g.slug));
  return [
    ...[...guides]
      .sort((a, b) => Number(b.badge === 'hand_checked') - Number(a.badge === 'hand_checked') || a.app.localeCompare(b.app))
      .map((g) => ({ slug: g.slug, app: g.app, guide: BADGE_LABEL[g.badge], difficulty: g.difficulty, composio_status: g.composio_status, verified: g.verified, unreadable: g.unreadable, badge: g.badge })),
    ...[...list]
      .sort((a, b) => a.rank - b.rank)
      .filter((e) => !have.has(e.slug))
      .map((e) => ({ slug: e.slug, app: e.app, guide: 'Generate on demand', difficulty: null, composio_status: e.composio_status, verified: null, badge: null })),
  ];
}

/** Providers where a real, logged setup attempt is done (data/field-notes); the home line names them only once this list has any.
 * Add a provider here when its attempt is merged (Google and Slack are not done yet). */
export const SETUP_ATTEMPTS: string[] = ['GitHub'];

/** The line under the home title: the library's scope, counted from the guides GET /api/guides returned, so it grows with every run. */
export function scopeLine(rows: IndexRow[], attempts: string[] = SETUP_ATTEMPTS): string {
  const hand = rows.filter((r) => r.badge === 'hand_checked').length;
  const drafts = rows.filter((r) => r.badge === 'agent_generated').length;
  const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs.join(''));
  const parts = [`${hand} hand-checked guides`, `${drafts} agent drafts`, 'a live agent for any other app', ...(attempts.length ? [`${attempts.length === 1 ? 'a real setup attempt' : 'real setup attempts'} on ${and(attempts)}`] : [])];
  return `${hand + drafts} apps: ${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}.`;
}

/**
 * The note beside a low Verified count (under half confirmed), so it reads for what it is: the larger cause of the rest,
 * "pages unreadable" (could not re-check) or "most claims not backed by their source" (read, and downgraded or disputed).
 * Nothing without the unreadable count, since the two cases cannot be told apart.
 */
export function verifiedNote(r: Pick<IndexRow, 'verified' | 'unreadable'>): string {
  if (!r.verified || !r.verified.m || r.unreadable == null) return ''; // null from D1 means not counted, like undefined
  const { n, m } = r.verified;
  if (n * 2 >= m) return '';
  // Under half confirmed: name the larger cause of the rest.
  return r.unreadable >= m - n - r.unreadable ? 'pages unreadable' : 'most claims not backed by their source';
}

/** The slug the Worker would give the typed text (a URL or alias such as gmail.com or google), or '' for text it refuses. */
const slugOf = (text: string) => {
  const n = normalise(text);
  return 'slug' in n ? n.slug : '';
};

/** The two filters, and the text typed in the search box: a row matches when its app name or slug contains it, or when
 * the text is a URL or alias of the row's app. */
export function filterIndex(rows: IndexRow[], f: { difficulty: Difficulty | ''; status: Status | ''; text?: string }): IndexRow[] {
  const text = (f.text ?? '').trim().toLowerCase();
  const slug = text && slugOf(text);
  return rows.filter(
    (r) =>
      (!f.difficulty || r.difficulty === f.difficulty) &&
      (!f.status || r.composio_status === f.status) &&
      (!text || r.app.toLowerCase().includes(text) || r.slug.includes(text) || r.slug === slug),
  );
}

/** The library guide the search box names exactly (slug, app name, app name without its bracket, or a URL or alias the
 * Worker maps to its slug), so it opens at once. A part of a name never matches. */
export function libraryMatch(rows: IndexRow[], query: string): IndexRow | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  const slug = slugOf(q);
  return rows.find((r) => r.verified && (r.slug === slug || [r.slug, r.app.toLowerCase(), r.app.replace(/\s*\(.*\)\s*$/, '').toLowerCase()].includes(q)));
}


/** The hand-checked guides in data/guides (index.test.ts keeps this in step with the files). */
export const HAND_CHECKED = [
  { slug: 'github', app: 'GitHub' },
  { slug: 'gmail', app: 'Gmail (Google)' },
  { slug: 'hubspot', app: 'HubSpot' },
  { slug: 'instagram', app: 'Instagram and Facebook Login (Meta)' },
  { slug: 'jira', app: 'Atlassian (Jira and Confluence)' },
  { slug: 'linear', app: 'Linear' },
  { slug: 'linkedin', app: 'LinkedIn' },
  { slug: 'notion', app: 'Notion' },
  { slug: 'shopify', app: 'Shopify' },
  { slug: 'slack', app: 'Slack' },
  { slug: 'twitter', app: 'X (Twitter)' },
  { slug: 'xero', app: 'Xero' },
  { slug: 'zoom', app: 'Zoom' },
];
/** The library names "Did you mean" may suggest: the hand-checked guides and the batch list, both in the bundle. Never a
 * guide from a live run: a run kept as "Patreoen" must not make a correctly typed "Patreon" look like a typo. */
export const KNOWN = [...HAND_CHECKED, ...(batch as ListEntry[]).map(({ slug, app }) => ({ slug, app }))];
/** "Did you mean …?" for the typed text, from KNOWN and the Composio toolkit snapshot. */
export const typo = (q: string) => didYouMean(q, KNOWN.map((k) => k.app));
/** The library guide a suggested name opens, by app name or by the slug the Worker gives it ("Twitter" opens X (Twitter));
 * undefined for a name only in the toolkit snapshot. */
export const knownSlug = (name: string) => KNOWN.find((k) => k.app === name || k.slug === slugOf(name))?.slug;
