import type { Guide } from '../shared/guide';
import type { Deps, Sink } from './run';

/**
 * Re-checks each cited claim against its page and returns the guide with levels downgraded where needed.
 * pages: text of pages the research call already fetched, keyed by URL.
 * Stub until T06: returns the guide unchanged.
 */
export async function verifyGuide(guide: Guide, pages: Record<string, string>, sink: Sink, deps: Deps): Promise<Guide> {
  return guide;
}
