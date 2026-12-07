// Evidence levels set by code, never by the model (spec section 6 step 4, ADR 0004).
// A host is official only if it is on the model's DOMAINS list and passes the checks below. When in doubt: community.
import type { Level } from '../shared/guide';

type Cite = { url: string; cited_text: string };

// Never official, whatever the model's DOMAINS line says.
const COMMUNITY_HOSTS = ['reddit.com', 'stackoverflow.com', 'medium.com', 'dev.to', 'news.ycombinator.com', 'githubusercontent.com'];
// Anyone can publish under these, so a page there says nothing about the provider.
export const SHARED_HOSTING = ['github.io', 'gitlab.io', 'pages.dev', 'workers.dev', 'vercel.app', 'netlify.app', 'herokuapp.com', 'web.app', 'firebaseapp.com', 'blogspot.com', 'substack.com', 'wordpress.com', 'notion.site'];

export const under = (host: string, domain: string) => host === domain || host.endsWith('.' + domain);

function parse(url: string): URL | undefined {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? u : undefined;
  } catch {
    return undefined;
  }
}

// shortcut: two-label public suffixes are matched by shape (co.uk, com.au, ...); use the Public Suffix List if a real one slips through.
export const isPublicSuffix = (d: string) => !d.includes('.') || /^(co|com|org|net|ac|gov|edu|ne|or|gob|nic)\.[a-z]{2}$/.test(d);

/** The DOMAINS hosts that may count as official: no public suffixes, shared hosting, community hosts or Composio. */
export function officialDomains(domains: string[]): string[] {
  return [...new Set(domains.map((d) => d.toLowerCase()))].filter(
    (d) => !isPublicSuffix(d) && ![...SHARED_HOSTING, ...COMMUNITY_HOSTS, 'composio.dev'].some((s) => under(d, s)),
  );
}

export function isCommunity(url: string): boolean {
  const u = parse(url);
  if (!u) return false;
  const host = u.hostname.toLowerCase();
  // github.com and gist.github.com hold anyone's code, READMEs, issues, PRs and wikis; docs.github.com is GitHub's own docs.
  return host === 'github.com' || host === 'gist.github.com' || [...COMMUNITY_HOSTS, ...SHARED_HOSTING].some((d) => under(host, d));
}

const isComposioDocs = (u: URL) => u.hostname === 'docs.composio.dev' || (u.hostname === 'composio.dev' && /^\/auth(\/|$)/.test(u.pathname));

/** A claim is about Composio itself when it sits in section composio or names Composio; only then do Composio docs count as official. */
export const aboutComposio = (section: string, text: string) => section === 'composio' || /composio/i.test(text);

/** domains: the provider's official hosts from the model's DOMAINS line. aboutComposio: the claim is about Composio itself. */
export function isOfficial(url: string, domains: string[], aboutComposio = false): boolean {
  const u = parse(url);
  if (!u || isCommunity(url)) return false;
  if (aboutComposio && isComposioDocs(u)) return true;
  const host = u.hostname.toLowerCase();
  return officialDomains(domains).some((d) => under(host, d));
}

export function levelOf(citations: Cite[], domains: string[], aboutComposio = false): Level {
  if (citations.length === 0) return 'unverified';
  return citations.some((c) => isOfficial(c.url, domains, aboutComposio) && c.cited_text.trim()) ? 'docs' : 'community';
}

const ORDER: Level[] = ['unverified', 'community', 'docs'];

/** The weakest of several levels; none means unverified. The agent never produces tested. */
export function weakest(levels: Level[]): Level {
  return levels.length === 0 ? 'unverified' : ORDER[Math.min(...levels.map((l) => Math.max(0, ORDER.indexOf(l))))];
}
