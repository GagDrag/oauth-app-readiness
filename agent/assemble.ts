// Turns the writer's draft into a stored guide: refs become levels and sources, code builds meta (spec section 6 step 5).
import { composioStatus } from '../shared/composio';
import { Guide, type Claim, type DraftClaim, type GuideDraft, type Meta } from '../shared/guide';
import { weakest } from './levels';
import type { NotFound, ResearchClaim } from './research';

export type RunInfo = { slug: string; app: string; toolkit: string; today: string; model: string; cost_usd: number; seconds: number; official_domains: string[] };

const isDraftClaim = (v: unknown): v is DraftClaim =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'refs,text';

/** A copy of a draft body with every draft claim replaced by fn(claim). */
export function mapDraftClaims<T>(node: unknown, fn: (c: DraftClaim) => T): unknown {
  if (isDraftClaim(node)) return fn(node);
  if (Array.isArray(node)) return node.map((v) => mapDraftClaims(v, fn));
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, mapDraftClaims(v, fn)]));
  return node;
}

/** Throws a ZodError when the result breaks a guide rule. */
export function assemble(draft: GuideDraft, claims: ResearchClaim[], notFound: NotFound[], info: RunInfo): Guide {
  const byId = new Map(claims.map((c) => [c.id, c]));

  const toClaim = ({ text, refs }: DraftClaim): Claim => {
    const used = refs.flatMap((r) => byId.get(r) ?? []);
    const seen = new Set<string>();
    const sources = used
      .flatMap((c) => c.citations.map((x) => ({ url: x.url, quote: x.cited_text })))
      .filter((s) => !seen.has(s.url + '\n' + s.quote) && !!seen.add(s.url + '\n' + s.quote));
    return {
      text: text.trim() || 'Not found.',
      level: sources.length ? weakest(used.map((c) => c.level)) : 'unverified',
      sources,
      checked_on: info.today,
      verify: sources.length ? 'pending' : 'no_source',
    };
  };

  const meta: Meta = {
    schema_version: 1,
    slug: info.slug,
    app: info.app,
    toolkit: info.toolkit,
    composio_status: composioStatus(info.toolkit),
    badge: 'agent_generated',
    checked_on: info.today,
    not_found: notFound,
    field_notes: [],
    official_domains: info.official_domains,
    run: { model: info.model, cost_usd: info.cost_usd, seconds: info.seconds },
  };
  return Guide.parse({ meta, body: mapDraftClaims(draft, toClaim) });
}
