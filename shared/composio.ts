// Composio status, derived from the static toolkit list plus hand-kept caveats (spec section 5).
import * as z from 'zod';
import data from '../docs/research/composio-toolkits.json';
import caveatData from './composio-caveats.json';
import { Day, type Guide, type Status } from './guide';

export const Caveat = z.strictObject({
  slug: z.string(),
  text: z.string().min(1),
  url: z.string().regex(/^https?:\/\/\S+$/),
  quote: z.string().trim().min(1),
  checked_on: Day,
});
export type Caveat = z.infer<typeof Caveat>;
export const caveats: Caveat[] = z.array(Caveat).parse(caveatData);

export type Toolkit = (typeof data.toolkits)[number];
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Every toolkit's display name, for the "Did you mean" check in slug.ts. */
export const TOOLKIT_NAMES = data.toolkits.map((t) => t.name);

// Built once: findToolkit runs on every request (twice in POST /api/generate), and keying 687 toolkits each time cost about 1 ms.
// The first toolkit in the list wins each key, as a search in list order would.
const BY_SLUG = new Map<string, Toolkit>();
const BY_KEY = new Map<string, Toolkit>();
for (const t of data.toolkits) {
  if (!BY_SLUG.has(t.slug)) BY_SLUG.set(t.slug, t);
  for (const k of [key(t.slug), key(t.name)]) if (!BY_KEY.has(k)) BY_KEY.set(k, t);
}

/** A toolkit by slug or display name, ignoring case, spaces and punctuation. */
export function findToolkit(name: string): Toolkit | undefined {
  return BY_SLUG.get(name.toLowerCase()) ?? BY_KEY.get(key(name));
}

/** The toolkit's own page in Composio's docs (auth type, managed app, auth config fields, redirect URI); undefined when the app is not in Composio. */
export const TOOLKIT_DOCS = 'https://docs.composio.dev/toolkits/';
export const toolkitUrl = (slug: string) => (data.toolkits.some((t) => t.slug === slug) ? TOOLKIT_DOCS + slug : undefined);

export function composioStatus(slug: string): Status {
  const t = data.toolkits.find((t) => t.slug === slug);
  if (!t) return 'not_in_composio';
  if (t.managed) return caveats.some((c) => c.slug === slug) ? 'managed_caveat' : 'managed';
  if (t.auth.some((a) => a === 'OAUTH2' || a === 'OAUTH1' || a === 'S2S_OAUTH2')) return 'own_app_needed';
  return t.auth.includes('DCR_OAUTH') ? 'no_app' : 'own_app_needed';
}

// What a step may not name for each Composio status: a managed app where there is none, Composio's toolkit page where
// the toolkit has no OAuth app of yours (no_app), and anything on Composio for an app that is not in it.
const MANAGED = /managed (oauth )?app|composio-managed|managed oauth/i;
const RULED_OUT: Record<Status, RegExp | undefined> = {
  managed: undefined,
  managed_caveat: undefined,
  own_app_needed: MANAGED,
  no_app: /managed (oauth )?app|composio-managed|managed oauth|toolkit page/i,
  not_in_composio: /composio|toolkit page|auth config|managed (oauth )?app/i,
};
// Saying there is none is not naming one: "Composio has no managed OAuth app, so create your own".
const NEGATED =
  /\b(?:no|not|without|lacks?|(?:does|do|did)(?: not|n['’]t)(?:\s+(?:offer|provide|have|ship|include))?|never(?:\s+(?:offer(?:s|ed)?|provide[sd]?|ship(?:s|ped)?|ha[sd]))?)\s+(?:(?:a|an|any|the)\s+)?(?:composio[- ]?)?managed(?:\s+oauth)?(?:\s+apps?)?\b|\b(?:composio[- ]?)?managed(?:\s+oauth)?\s+apps?\s+(?:is|are)(?:\s+not|n['’]t)\s+(?:available|offered|provided)\b|\bnot (?:in|on) composio\b/gi;

/** True when a step's text names what the app's Composio status rules out (agent/write.ts drops such steps from new drafts; the
 * guide page, the Markdown and the brief drop them from stored agent drafts written before that check). */
export const ruledOut = (status: Status, text: string) => !!RULED_OUT[status]?.test(text.replace(NEGATED, ' '));
/** The steps a guide shows: an agent draft stored before the writer's Composio check (agent/write.ts fitComposio) loses the
 * steps its status rules out, as a new draft would; a hand-checked guide shows every step. Here, not in web/lib/labels.ts,
 * because the browser tests import labels and cannot load the toolkit JSON. */
export const shownSteps = (guide: Guide) =>
  guide.meta.badge === 'agent_generated' ? guide.body.steps.filter((s) => !ruledOut(guide.meta.composio_status, s.claim.text)) : guide.body.steps;
/** The Composio box a guide shows: on an agent draft stored before the writer's check, a sentence its status rules out is
 * left out (apollo_mcp's "Use the default redirect URI from ... Composio's toolkit page" on a no-app toolkit). These are
 * fixed slots, so the sentence goes, not the claim; a claim with nothing left shows no line. */
export function shownComposio(guide: Guide): Guide['body']['composio'] {
  const { composio } = guide.body;
  if (guide.meta.badge !== 'agent_generated') return composio;
  const fit = (c: Guide['body']['composio']['today']) => ({
    ...c,
    text: c.text.split(/(?<=[.!?])\s+/).filter((s) => !ruledOut(guide.meta.composio_status, s)).join(' '),
  });
  return { today: fit(composio.today), move_when: fit(composio.move_when), own_vs_managed: fit(composio.own_vs_managed) };
}
