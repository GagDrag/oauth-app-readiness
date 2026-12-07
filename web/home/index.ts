// The library index: guides from GET /api/guides merged with the batch list (spec section 9).
import type { Guide, Status } from '../../shared/guide';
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
};
export type ListEntry = { rank: number; slug: string; app: string; composio_status: Status; why: string };
export type IndexRow = {
  slug: string;
  app: string;
  guide: string;
  difficulty: Difficulty | null;
  composio_status: Status;
  verified: { n: number; m: number } | null;
};

/** Guides first, by app name; then list entries that have no guide yet, in priority order. */
export function mergeIndex(guides: GuideRow[], list: ListEntry[]): IndexRow[] {
  const have = new Set(guides.map((g) => g.slug));
  return [
    ...[...guides]
      .sort((a, b) => a.app.localeCompare(b.app))
      .map((g) => ({ slug: g.slug, app: g.app, guide: BADGE_LABEL[g.badge], difficulty: g.difficulty, composio_status: g.composio_status, verified: g.verified })),
    ...[...list]
      .sort((a, b) => a.rank - b.rank)
      .filter((e) => !have.has(e.slug))
      .map((e) => ({ slug: e.slug, app: e.app, guide: 'Generate on demand', difficulty: null, composio_status: e.composio_status, verified: null })),
  ];
}

/** The two filters, and the text typed in the search box: a row matches when its app name or slug contains it. */
export function filterIndex(rows: IndexRow[], f: { difficulty: Difficulty | ''; status: Status | ''; text?: string }): IndexRow[] {
  const text = (f.text ?? '').trim().toLowerCase();
  return rows.filter(
    (r) =>
      (!f.difficulty || r.difficulty === f.difficulty) &&
      (!f.status || r.composio_status === f.status) &&
      (!text || r.app.toLowerCase().includes(text) || r.slug.includes(text)),
  );
}

/** The library guide the search box names exactly (slug, app name, or app name without its bracket), so it opens at once. */
export function libraryMatch(rows: IndexRow[], query: string): IndexRow | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return rows.find((r) => r.verified && [r.slug, r.app.toLowerCase(), r.app.replace(/\s*\(.*\)\s*$/, '').toLowerCase()].includes(q));
}

/** Which rows start a new group, for a rule between groups. Rows are grouped by their Guide label when each label forms
 * one run (hand-checked, agent drafts, generate on demand); while guides of both badges are mixed by name, the only
 * break is between apps with a guide and apps without one. */
export function groupStarts(rows: IndexRow[]): boolean[] {
  const runs = rows.filter((r, i) => i === 0 || r.guide !== rows[i - 1].guide).length;
  const byLabel = runs === new Set(rows.map((r) => r.guide)).size;
  const key = (r: IndexRow) => (byLabel ? r.guide : r.verified !== null);
  return rows.map((r, i) => i > 0 && key(r) !== key(rows[i - 1]));
}
