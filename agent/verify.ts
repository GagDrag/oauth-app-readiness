import type { Guide } from '../shared/guide';
import type { Deps, Sink } from './run';

/**
 * Re-checks each cited claim against its page and resolves to the guide with levels downgraded where needed,
 * plus what the check cost in USD.
 * pages: text of pages the research call already fetched, keyed by URL.
 * Stub until T06: returns the guide unchanged at no cost.
 */
export async function verifyGuide(guide: Guide, pages: Record<string, string>, sink: Sink, deps: Deps): Promise<{ guide: Guide; cost_usd: number }> {
  return { guide, cost_usd: 0 };
}
