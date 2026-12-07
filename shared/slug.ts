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

// Brand names where Composio's toolkit list runs words together or drops a capital ("Googlecontacts", "Paypal").
const NAMES: Record<string, string> = {
  googlecontacts: 'Google Contacts',
  googleforms: 'Google Forms',
  netsuite: 'NetSuite',
  paypal: 'PayPal',
  tiktok: 'TikTok',
};

export type Normalised = { slug: string; app: string; toolkit: string } | { error: string };

export function normalise(query: string): Normalised {
  const q = query.trim();
  if (!q) return { error: 'Type an app name or a URL.' };
  if (q.length > 100) return { error: 'That is too long. Use 100 characters or fewer.' };
  if (!/^[\p{L}\p{N} .\-_/:?=&#%+~]+$/u.test(q)) return { error: 'Use letters, numbers, spaces and URL characters only.' };

  let name = q.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[/?#]/)[0].split(':')[0].replace(/^www\./i, '');
  // A local host or an IP address is never an app, and a run for it would only spend.
  const host = name.trim().replace(/\.$/, ''); // "localhost." is localhost
  if (/(^|\.)localhost(\.localdomain)?$/i.test(host) || /^\d+(\.\d+){3}$/.test(host)) return { error: 'Type an app name or a URL.' };
  // A host: keep the label before the TLD (mail.google.com -> google, freee.co.jp -> freee).
  // shortcut: two-part suffixes are matched by shape, as agent/levels.ts does (co.uk, com.au, ...); use the Public Suffix List if a real one slips through.
  const fromHost = name.includes('.') && !name.includes(' ');
  if (fromHost) {
    const parts = name.split('.').filter(Boolean);
    const twoPart = parts.length > 2 && /^(co|com|org|net|ac|gov|edu|ne|or|gob|nic)\.[a-z]{2}$/i.test(parts.slice(-2).join('.'));
    name = parts.length > 1 ? parts[parts.length - (twoPart ? 3 : 2)] : (parts[0] ?? '');
  }
  name = name.trim();
  const wanted = ALIASES[name.toLowerCase()] ?? name;
  const toolkit = findToolkit(wanted);
  if (toolkit) return { slug: toolkit.slug, app: NAMES[toolkit.slug] ?? toolkit.name, toolkit: toolkit.slug };
  const slug = wanted.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  // One character is never an app ("G:/basecamp" gave "g" and two paid runs that could not work).
  if (slug.length < 2) return { error: 'Type an app name or a URL.' };
  // A host label is lower case by convention, not by brand ("etsy" from www.etsy.com); a typed name keeps its case (freee).
  return { slug, app: fromHost ? name.charAt(0).toUpperCase() + name.slice(1) : name, toolkit: '' };
}

/** What the Worker sends the agent function: the toolkit slug when there is one, since some display names (Aha!, WordPress.com) do not normalise back to their slug. */
export const runQuery = (n: { app: string; toolkit: string }) => n.toolkit || n.app;
