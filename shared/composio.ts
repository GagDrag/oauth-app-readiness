// Composio status, derived from the static toolkit list plus hand-kept caveats (spec section 5).
import * as z from 'zod';
import data from '../docs/research/composio-toolkits.json';
import caveatData from './composio-caveats.json';
import { Day, type Status } from './guide';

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

/** A toolkit by slug or display name, ignoring case, spaces and punctuation. */
export function findToolkit(name: string): Toolkit | undefined {
  const k = key(name);
  return data.toolkits.find((t) => t.slug === name.toLowerCase()) ?? data.toolkits.find((t) => key(t.slug) === k || key(t.name) === k);
}

export function composioStatus(slug: string): Status {
  const t = data.toolkits.find((t) => t.slug === slug);
  if (!t) return 'not_in_composio';
  if (t.managed) return caveats.some((c) => c.slug === slug) ? 'managed_caveat' : 'managed';
  if (t.auth.some((a) => a === 'OAUTH2' || a === 'OAUTH1' || a === 'S2S_OAUTH2')) return 'own_app_needed';
  return 'no_app'; // every bring-your-own toolkit without classic OAuth uses DCR_OAUTH in the data file
}
