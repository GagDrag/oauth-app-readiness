// Evidence levels set by code, never by the model (spec section 6 step 4, ADR 0004).
import type { Level } from '../shared/guide';

type Cite = { url: string; cited_text: string };

// Never official, whatever the model's DOMAINS line says.
const COMMUNITY_HOSTS = ['reddit.com', 'stackoverflow.com', 'medium.com', 'dev.to', 'news.ycombinator.com'];

const under = (host: string, domain: string) => host === domain || host.endsWith('.' + domain);

function parse(url: string): URL | undefined {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u : undefined;
  } catch {
    return undefined;
  }
}

export function isCommunity(url: string): boolean {
  const u = parse(url);
  if (!u) return false;
  const host = u.hostname.toLowerCase();
  if (COMMUNITY_HOSTS.some((d) => under(host, d))) return true;
  // github.com/<owner>/<repo>/issues|discussions/... and github.com/orgs/<org>/discussions/...
  return host === 'github.com' && /^\/[^/]+\/[^/]+\/(issues|discussions)(\/|$)/.test(u.pathname);
}

/** domains: the provider's official hosts from the model's DOMAINS line. */
export function isOfficial(url: string, domains: string[]): boolean {
  const u = parse(url);
  if (!u || isCommunity(url)) return false;
  const host = u.hostname.toLowerCase();
  return domains.some((d) => under(host, d));
}

export function levelOf(citations: Cite[], domains: string[]): Level {
  if (citations.length === 0) return 'unverified';
  return citations.some((c) => isOfficial(c.url, domains) && c.cited_text.trim()) ? 'docs' : 'community';
}

const ORDER: Level[] = ['unverified', 'community', 'docs'];

/** The weakest of several levels; none means unverified. The agent never produces tested. */
export function weakest(levels: Level[]): Level {
  return levels.length === 0 ? 'unverified' : ORDER[Math.min(...levels.map((l) => Math.max(0, ORDER.indexOf(l))))];
}
