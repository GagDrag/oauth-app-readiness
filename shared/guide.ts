// The guide schema: one source of truth for the UI, Worker, seeds, evals and the writer call (spec section 4).
import * as z from 'zod';

export const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const Level = z.enum(['tested', 'docs', 'community', 'unverified']);
export const Verify = z.enum(['pending', 'confirmed', 'downgraded', 'disputed', 'unreachable', 'no_source']);
export const Status = z.enum(['managed', 'managed_caveat', 'own_app_needed', 'no_app', 'not_in_composio']);
export const Band = z.enum(['minutes', 'hours', 'days', 'weeks', 'months', 'unknown', 'not_applicable']);

export const Source = z.strictObject({ url: z.string(), quote: z.string() });
export const Claim = z.strictObject({ text: z.string().min(1), level: Level, sources: z.array(Source), checked_on: Day, verify: Verify });
// refs = ids from the research claim table, e.g. "c12"
export const DraftClaim = z.strictObject({ text: z.string(), refs: z.array(z.string()) });

// Body is defined once over the claim shape. Keep it free of optional, nullable, recursive and length-limited fields:
// bodyOf(DraftClaim) is sent to Claude as a structured-output schema (a test checks the emitted JSON Schema).
// A stage's time can take its own claim shape (the stored Guide adds an optional card sentence; the writer's draft does not).
export function bodyOf<C extends z.ZodType, T extends z.ZodType = C>(claim: C, time?: T) {
  const stage = z.strictObject({ band: Band, time: (time ?? claim) as T, conditions: z.array(claim) });
  const track = z.strictObject({
    name: z.string(),
    scopes: z.array(z.string()),
    difficulty: z.enum(['self_serve', 'review_for_public_use', 'heavy_review', 'partner_gated']),
    cost_to_unlimited: z.enum(['none', 'paid', 'unknown']),
    stages: z.strictObject({ own_account: stage, limited: stage, unlimited: stage }),
    traction_gate: z.array(claim),
  });
  return z.strictObject({
    summary: claim,
    tracks: z.array(track), // 1-4, first = the scopes Composio requests by default (checked in Guide)
    composio: z.strictObject({ today: claim, move_when: claim, own_vs_managed: claim }),
    cost: z.array(claim),
    listing: z.array(claim),
    customer_approval: z.array(claim),
    steps: z.array(
      z.strictObject({
        actor: z.enum(['agent', 'you', 'wait']),
        stage: z.enum(['own_account', 'limited', 'unlimited', 'listing']),
        time: z.string(),
        claim,
      }),
    ),
    requirements: z.array(z.strictObject({ item: z.string(), need: z.enum(['required', 'not_required', 'depends']), claim })),
    gotchas: z.array(claim),
    upcoming: z.array(z.strictObject({ date: z.string(), claim })),
    blockers: z.array(claim),
    agent_can: z.array(claim),
  });
}

export const GuideDraft = bodyOf(DraftClaim);

export const FieldNote = z.strictObject({ id: z.string().min(1), date: Day, did: z.string(), saw: z.string(), minutes: z.number().nonnegative() });

export const Meta = z.strictObject({
  schema_version: z.literal(1),
  slug: z.string().regex(/^[a-z0-9_]+$/),
  app: z.string().min(1),
  toolkit: z.string(), // '' when the app is not in Composio
  composio_status: Status,
  badge: z.enum(['hand_checked', 'agent_generated']),
  checked_on: Day,
  not_found: z.array(z.strictObject({ section: z.string(), what: z.string(), checked: z.array(z.string()) })),
  field_notes: z.array(FieldNote),
  // Hosts the agent treated as official for docs-level claims; absent in older guide files.
  official_domains: z.array(z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/)).default([]),
  run: z.strictObject({ model: z.string(), cost_usd: z.number(), seconds: z.number() }), // zeros for hand-checked guides
});

const isHttp = (url: string) => /^https?:\/\/\S+$/i.test(url);
const isFootnote = (url: string) => /^#fn-[\w-]+$/.test(url);

export type Claim = z.infer<typeof Claim>;
export type Found = { path: string; claim: Claim };

/** Every claim in a guide body, with its JSON pointer (e.g. /body/gotchas/2). */
// Must count the same claims as the guide_index view (migrations/0003, redefined in 0004), which stores "N of M" and unreadable for the index page.
export function claimsOf(guide: { body: unknown }): Found[] {
  const walk = (node: unknown, path: string): Found[] => {
    if (Array.isArray(node)) return node.flatMap((v, i) => walk(v, `${path}/${i}`));
    if (!node || typeof node !== 'object') return [];
    if ('level' in node && 'verify' in node) return [{ path, claim: node as Claim }];
    return Object.entries(node).flatMap(([k, v]) => walk(v, `${path}/${k}`));
  };
  return walk(guide.body, '/body');
}

// Word tokens of a text; `stop` marks a token followed by a sentence or clause end (. ; : ! ?), `pause` by any punctuation.
const tokens = (s: string) => {
  const ms = [...s.toLowerCase().matchAll(/[\p{L}\p{N}'’+-]+/gu)];
  return ms.map((m, i) => {
    const gap = s.slice(m.index + m[0].length, ms[i + 1]?.index ?? s.length);
    return { w: m[0], stop: /[.;:!?]/.test(gap), pause: /[^\s]/.test(gap) };
  });
};
// Words that belong to the words after them: a number ("10 weeks"), a negation ("not guaranteed"), a limit ("only", "up to",
// "at least", "under", "over") and a condition ("if", "unless", "until", "after", "before").
const BINDS = /\d|^(?:not|no|never|without|none|nor|only|up|least|under|over|if|unless|until|after|before)$|n['’]t$/;
// A negation also belongs to the word right before it ("are not"), and a condition to the word before it in the same
// clause ("Sharing, if you answer"); "days, not guaranteed" can go as a whole.
const NEGATES = /^(?:not|no|never|without|none|nor)$|n['’]t$/;
const CONDITIONS = /^(?:only|if|unless|until)$/;
const JOINS = /^(?:to|and|or|than)$/;

/**
 * True when a card sentence is a cut of the claim text: every word of the card is in the text, in the same order, and no
 * guarded word (a number, a negation, a limit such as "only" or "up to", a condition such as "if") is cut out of a phrase
 * whose other words the card keeps ("not guaranteed" may not become "guaranteed", "up to 10 weeks" not "10 weeks").
 * A kept number also keeps the word after it, its unit ("10 business days" may not become "10 days").
 * Case and punctuation are ignored, except that a sentence or clause end lets a negation after it go.
 * This checks word order and guarded words, not meaning: a number can still end up next to another noun, so a person
 * reads every card sentence against its claim.
 */
export function isCut(card: string, text: string): boolean {
  const c = tokens(card).map((x) => x.w);
  const tt = tokens(text);
  const t = tt.map((x) => x.w);
  const seen = new Map<string, boolean>();
  // t[from..to) are dropped; t[from - 1] is kept when kept > 0, and t[to] is kept unless the card is used up.
  const dropOk = (from: number, to: number, kept: number) => {
    for (let k = from; k < to; k++) {
      const next = k === to - 1 && kept < c.length;
      if (next && (BINDS.test(t[k]) || (t[k] === 'to' && t[k - 1] === 'up' && k > from))) return false;
      if (k === from && kept > 0 && JOINS.test(t[k - 1]) && /\d/.test(t[k])) return false;
      if (k === from && kept > 0 && ((!tt[k - 1].pause && NEGATES.test(t[k])) || (!tt[k - 1].stop && CONDITIONS.test(t[k])))) return false;
    }
    return true;
  };
  // unit: t[j - 1] was a kept number, so t[j] must be kept next.
  const go = (i: number, j: number, unit: boolean): boolean => {
    const key = i + ',' + j + ',' + unit;
    if (seen.has(key)) return seen.get(key)!;
    let ok = false;
    if (i === c.length) ok = !(unit && j < t.length) && dropOk(j, t.length, i);
    else for (let p = j; p < (unit ? j + 1 : t.length) && !ok; p++) ok = t[p] === c[i] && dropOk(j, p, i) && go(i + 1, p + 1, /\d/.test(t[p]));
    seen.set(key, ok);
    return ok;
  };
  return c.length > 0 && go(0, 0, false);
}

/** A stage's time on a stored guide: a claim, plus on a hand-checked guide an optional card sentence, a cut of the claim (isCut) the verdict card shows on its own. */
export const StageTime = Claim.extend({ card: z.string().trim().min(1).max(80).optional() });

export const Guide = z.strictObject({ meta: Meta, body: bodyOf(Claim, StageTime) }).superRefine((g, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  const notes = new Set(g.meta.field_notes.map((n) => n.id));
  if (g.body.tracks.length < 1 || g.body.tracks.length > 4) fail('a guide has 1 to 4 tracks');
  for (const t of g.body.tracks)
    for (const [k, s] of Object.entries(t.stages)) {
      const card = s.time.card;
      if (card === undefined) continue;
      if (g.meta.badge !== 'hand_checked') fail(`${t.name} ${k}: only a hand-checked guide may hold a card sentence`);
      if (!isCut(card, s.time.text)) fail(`${t.name} ${k}: the card sentence "${card}" must be a cut of the claim text`);
    }
  for (const nf of g.meta.not_found) {
    if (nf.checked.length === 0 || !nf.checked.every(isHttp)) fail(`not_found "${nf.what}" must name at least one checked http(s) URL`);
  }
  for (const { path, claim } of claimsOf(g)) {
    const { level, sources } = claim;
    if (!sources.every((s) => isHttp(s.url) || isFootnote(s.url))) fail(`${path}: source URLs must be http(s) or #fn-<id>`);
    if (sources.length === 0 && (level !== 'unverified' || claim.verify !== 'no_source')) fail(`${path}: a claim with no source must be unverified with verify no_source`);
    if (level === 'docs' && !sources.some((s) => isHttp(s.url) && s.quote.trim())) fail(`${path}: a docs claim needs an http(s) source with a quote`);
    if (level === 'community' && !sources.some((s) => isHttp(s.url))) fail(`${path}: a community claim needs an http(s) source`);
    if (level === 'tested') {
      if (g.meta.badge !== 'hand_checked') fail(`${path}: only a hand-checked guide may hold tested`);
      if (!sources.some((s) => isFootnote(s.url) && notes.has(s.url.slice(4)))) fail(`${path}: tested needs a #fn- source that matches a field note`);
    }
  }
});

/** Verified share: confirmed claims out of claims with an http(s) source, shown as "N of M". */
export function verifiedShare(guide: Guide): { n: number; m: number } {
  const sourced = claimsOf(guide).filter(({ claim }) => claim.sources.some((s) => isHttp(s.url)));
  return { n: sourced.filter(({ claim }) => claim.verify === 'confirmed').length, m: sourced.length };
}

export type Level = z.infer<typeof Level>;
export type Verify = z.infer<typeof Verify>;
export type Status = z.infer<typeof Status>;
export type DraftClaim = z.infer<typeof DraftClaim>;
export type GuideDraft = z.infer<typeof GuideDraft>;
export type FieldNote = z.infer<typeof FieldNote>;
export type Meta = z.infer<typeof Meta>;
export type Guide = z.infer<typeof Guide>;
