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
  badge: Guide['meta']['badge'] | null; // null: on the list, no guide yet
};

/** Hand-checked guides, then agent drafts, each by app name; then list entries that have no guide yet, in priority order. */
export function mergeIndex(guides: GuideRow[], list: ListEntry[]): IndexRow[] {
  const have = new Set(guides.map((g) => g.slug));
  return [
    ...[...guides]
      .sort((a, b) => Number(b.badge === 'hand_checked') - Number(a.badge === 'hand_checked') || a.app.localeCompare(b.app))
      .map((g) => ({ slug: g.slug, app: g.app, guide: BADGE_LABEL[g.badge], difficulty: g.difficulty, composio_status: g.composio_status, verified: g.verified, badge: g.badge })),
    ...[...list]
      .sort((a, b) => a.rank - b.rank)
      .filter((e) => !have.has(e.slug))
      .map((e) => ({ slug: e.slug, app: e.app, guide: 'Generate on demand', difficulty: null, composio_status: e.composio_status, verified: null, badge: null })),
  ];
}

export function filterIndex(rows: IndexRow[], f: { difficulty: Difficulty | ''; status: Status | '' }): IndexRow[] {
  return rows.filter((r) => (!f.difficulty || r.difficulty === f.difficulty) && (!f.status || r.composio_status === f.status));
}
