// Turns what a user types (an app name or URL) into a guide slug (spec sections 6 and 9).
import { findToolkit } from './composio';

const ALIASES: Record<string, string> = {
  confluence: 'jira',
  atlassian: 'jira',
  google: 'gmail',
  facebook: 'instagram',
  meta: 'instagram',
  x: 'twitter',
};

export type Normalised = { slug: string; app: string; toolkit: string } | { error: string };

export function normalise(query: string): Normalised {
  const q = query.trim();
  if (!q) return { error: 'Type an app name or a URL.' };
  if (q.length > 100) return { error: 'That is too long. Use 100 characters or fewer.' };
  if (!/^[\p{L}\p{N} .\-_/:?=&#%+~]+$/u.test(q)) return { error: 'Use letters, numbers, spaces and URL characters only.' };

  let name = q.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[/?#]/)[0].split(':')[0].replace(/^www\./i, '');
  // A host: keep the label before the TLD (mail.google.com -> google).
  // shortcut: two-part TLDs such as co.uk give the wrong label; add a suffix list if users hit it.
  const fromHost = name.includes('.') && !name.includes(' ');
  if (fromHost) {
    const parts = name.split('.').filter(Boolean);
    name = parts.length > 1 ? parts[parts.length - 2] : (parts[0] ?? '');
  }
  name = name.trim();
  const wanted = ALIASES[name.toLowerCase()] ?? name;
  const toolkit = findToolkit(wanted);
  if (toolkit) return { slug: toolkit.slug, app: toolkit.name, toolkit: toolkit.slug };
  const slug = wanted.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  // One character is never an app ("G:/basecamp" gave "g" and two paid runs that could not work).
  if (slug.length < 2) return { error: 'Type an app name or a URL.' };
  // A host label is lower case by convention, not by brand ("etsy" from www.etsy.com); a typed name keeps its case (freee).
  return { slug, app: fromHost ? name.charAt(0).toUpperCase() + name.slice(1) : name, toolkit: '' };
}

/** What the Worker sends the agent function: the toolkit slug when there is one, since some display names (Aha!, WordPress.com) do not normalise back to their slug. */
export const runQuery = (n: { app: string; toolkit: string }) => n.toolkit || n.app;
