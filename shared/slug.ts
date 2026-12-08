// Turns what a user types (an app name or URL) into a guide slug (spec sections 6 and 9).
import { findToolkit, TOOLKIT_NAMES } from './composio';

const ALIASES: Record<string, string> = {
  confluence: 'jira',
  atlassian: 'jira',
  google: 'gmail',
  facebook: 'instagram',
  meta: 'instagram',
  x: 'twitter',
};
// An alias names a company, so a host takes it only on that company's own domain. Elsewhere (x.ai is xAI, meta.ai is Meta AI)
// the label is refused: run as "Meta" it would come back from the agent function as Instagram, since a typed "Meta" is.
const ALIAS_DOMAINS = new Set(['x.com', 'meta.com', 'facebook.com', 'google.com', 'atlassian.com', 'atlassian.net']);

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

  let name = q.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[/?#]/)[0].split(':')[0].trim().replace(/^www\./i, '').trim(); // "https:// www. slack.com" is the host slack.com, as the agent function reads it
  // A local host or an IP address is never an app, and a run for it would only spend.
  const host = name.trim().replace(/\.$/, ''); // "localhost." is localhost
  if (/(^|\.)localhost(\.localdomain)?$/i.test(host) || /^\d+(\.\d+){3}$/.test(host)) return { error: 'Type an app name or a URL.' };
  // A host: keep the label before the TLD (mail.google.com -> google, freee.co.jp -> freee).
  // shortcut: two-part suffixes are matched by shape, as agent/levels.ts does (co.uk, com.au, ...); use the Public Suffix List if a real one slips through.
  const fromHost = name.includes('.') && !name.includes(' ');
  if (fromHost) {
    const parts = name.split('.').filter(Boolean);
    const twoPart = parts.length > 2 && /^(co|com|org|net|ac|gov|edu|ne|or|gob|nic)\.[a-z]{2}$/i.test(parts.slice(-2).join('.'));
    const at = Math.max(0, parts.length - (twoPart ? 3 : 2));
    name = parts[at] ?? '';
    if (ALIASES[name.trim().toLowerCase()] && !ALIAS_DOMAINS.has(parts.slice(at).join('.').toLowerCase())) return { error: "Type the app's name instead of its URL." };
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

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Edits from a to b: insert, delete, change, or swap two neighbours (optimal string alignment). Keeps the rows it
 * needs (this one, the last, and the one before for a swap) instead of the whole table: it runs on every request. */
function distance(a: string, b: string): number {
  let before = new Array<number>(b.length + 1).fill(0);
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  let row = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, last, row] = [last, row, before];
  }
  return last[b.length];
}

type Known = Map<string, { name: string; library: boolean }>; // by key; the library's spelling wins
let memo: { library: string[]; toolkits: string[]; known: Known } | undefined;
/** The known names by key, built once for the lists typo passes (the same two arrays on every call), not per request.
 * shortcut: one cached pair, matched by array identity, so the lists must never be changed in place; key on content if they ever are. */
function knownByKey(library: string[], toolkits: string[]): Known {
  if (memo?.library === library && memo.toolkits === toolkits) return memo.known;
  const known: Known = new Map();
  for (const name of toolkits) known.set(key(name), { name, library: false });
  for (const name of library) known.set(key(name), { name, library: true }).set(key(name.replace(/\s*\(.*\)\s*$/, '')), { name, library: true });
  memo = { library, toolkits, known };
  return known;
}

/** The one known name the typed text is a near miss of, or undefined: an exact name, a tie outside the library, or
 * nothing close. One edit for 4 to 11 letters, two from 12, none for 3 or fewer; 8 to 11 letters allow one edit, not two,
 * because two let real toolkits suggest each other (Google Meet and Google Keep, Databox and Datadog). */
export function nearest(typed: string, library: string[], toolkits: string[]): string | undefined {
  const k = key(typed);
  const known = knownByKey(library, toolkits);
  if (known.has(k)) return undefined;
  let best = Infinity;
  let near: { name: string; library: boolean }[] = [];
  for (const [nk, entry] of known) {
    const shorter = Math.min(k.length, nk.length);
    const allowed = shorter <= 3 ? 0 : shorter <= 11 ? 1 : 2;
    if (Math.abs(k.length - nk.length) > allowed) continue; // more letters apart than edits allowed: skip the distance
    const d = distance(k, nk);
    if (d > allowed || d > best) continue;
    if (d < best) [best, near] = [d, []];
    if (!near.some((n) => n.name === entry.name)) near.push(entry);
  }
  if (near.length === 1) return near[0].name;
  const inLibrary = near.filter((n) => n.library);
  return inLibrary.length === 1 ? inLibrary[0].name : undefined;
}

/** "Did you mean Patreon?" for a typed app name, asked before the bot check and any spend. Nothing for a URL (its host
 * names the app), an alias or toolkit the Worker already maps, or text the Worker refuses. */
export function didYouMean(typed: string, library: string[], toolkits: string[] = TOOLKIT_NAMES): string | undefined {
  const q = typed.trim();
  const n = normalise(q);
  if ('error' in n || n.toolkit || /^[a-z][a-z0-9+.-]*:\/\//i.test(q) || (q.includes('.') && !q.includes(' '))) return undefined;
  return nearest(q, library, toolkits);
}
