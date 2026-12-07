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
export function bodyOf<C extends z.ZodType>(claim: C) {
  const stage = z.strictObject({ band: Band, time: claim, conditions: z.array(claim) });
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

export const Guide = z.strictObject({ meta: Meta, body: bodyOf(Claim) }).superRefine((g, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  const notes = new Set(g.meta.field_notes.map((n) => n.id));
  if (g.body.tracks.length < 1 || g.body.tracks.length > 4) fail('a guide has 1 to 4 tracks');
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
