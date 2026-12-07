// Call 2 of the live agent: the claim table in, a guide body draft out (spec section 6 step 5).
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { GuideDraft, type DraftClaim, type Status } from '../shared/guide';
import { mapDraftClaims } from './assemble';
import { BETAS, costUsd, MODELS, PRICES } from './config';
import { WRITE_PROMPT } from './prompts/write';
import type { NotFound, ResearchClaim } from './research';
import { RunError, withCost, type Deps } from './run';

export type WriteInput = {
  app: string;
  composio_status: Status;
  claims: ResearchClaim[];
  notFound: NotFound[];
};

// Only the schema is sent: we parse the text ourselves so stop_reason is checked before the JSON is.
const { parse: _, ...FORMAT } = betaZodOutputFormat(GuideDraft);
const FAILED = 'The guide could not be written this time. Try again in a few minutes.';

// Units a number may be written against ("5GB" is "5 gb"). Any other letters touching a number make one token that must
// appear as it is in the sources (3LO, 1024x1024, Q3, 31st, 6mo, v2).
const GLUED_UNIT = /^(k|m|b|kb|mb|gb|tb|ms|s|h|hr|hrs|d|min|mins)$/;
// Words after a number that cannot introduce its unit ("50 with no review"); "of", "to", "for" and the like can.
const NO_UNIT = new Set(['with', 'and', 'but', 'if', 'that', 'which', 'is', 'are', 'was', 'were']);

// Each number with the word after it ("10 business"), lower-case; "1,000" and "1000" are the same number.
// A year-shaped number written without a comma (2025) matches only another such year, without the word after it.
const numbers = (s: string) =>
  [...s.toLowerCase().matchAll(/(?<![a-z0-9.,])([a-z]*)(\d+(?:[.,]\d+)*)([a-z0-9]*)(?:[\s-]+([a-z]+)(?:[\s-]+([a-z]+))?)?/g)].map(
    ([, pre, n, post, a1, a2]) => {
      if (pre || (post && !GLUED_UNIT.test(post))) return [pre + n + post, undefined];
      if (/^(19|20)\d\d$/.test(n)) return ['year ' + n, undefined];
      const value = String(Number(n.replace(/,/g, '')));
      // A unit, glued or spaced, keeps the word after it: "100k users" is not "100k requests"; 5GB and 5 GB are the same.
      const [unit, next] = post ? [post, a1] : a1 && GLUED_UNIT.test(a1) ? [a1, a2] : [undefined, a1];
      if (unit) return [value, next && !NO_UNIT.has(next) ? `${unit} ${next}` : unit];
      return [value, next !== undefined && NO_UNIT.has(next) ? undefined : next];
    },
  );
const withWord = (s: string) => numbers(s).map(([n, w]) => (w ? `${n} ${w}` : n));

/**
 * The writer must not change facts: every number in a draft claim, with the word after it, must appear in the text or
 * cited quotes of the research claims it references ("10 days" fails against "10 business days"). If one does not,
 * the sentences holding such numbers are dropped, as long as the first sentence stays; otherwise the text is the first
 * referenced claim (the writer's main ref), unchanged.
 * Either way every number shown is in the referenced claims, and the text stays short.
 */
export function keepNumbers(draft: GuideDraft, claims: ResearchClaim[], log: Deps['log']): GuideDraft {
  const byId = new Map(claims.map((c) => [c.id, c]));
  return mapDraftClaims(draft, (dc: DraftClaim) => {
    const used = dc.refs.flatMap((r) => byId.get(r) ?? []);
    if (used.length === 0) return dc; // no refs: shown as Unverified anyway
    const sources = used.flatMap((c) => [c.text, ...c.citations.map((x) => x.cited_text)]);
    const known = new Set([...sources.flatMap(withWord), ...sources.flatMap(numbers).map(([n]) => n)]);
    const unknown = (t: string) => withWord(t).filter((n) => !known.has(n));
    const missing = unknown(dc.text);
    if (missing.length === 0) return dc;
    const sentences = dc.text.split(/(?<=[.!?])\s+/);
    const kept = unknown(sentences[0]).length === 0 ? sentences.filter((s) => unknown(s).length === 0).join(' ').trim() : '';
    const text = kept || used[0].text;
    log('writer changed a number, kept the research text', {
      refs: dc.refs,
      missing,
      from: dc.text,
      to: text,
    });
    return { ...dc, text };
  }) as GuideDraft;
}

// A time that says nothing. A step with no known time gets ''. A stage time gets the band's own word, "unknown", which a page
// hides next to the band (pull request #43's addsToBand, and part 2), so it reads "Unknown" once, as on the stored guides.
// A not_applicable stage is left alone: its "N/A" is not an unknown.
const BARE_UNKNOWN = /^\s*(unknown|not (known|found|stated|given|published)|n\/a|tbd|\?)\s*[.!]?\s*$/i;

/** No time text that says nothing beyond the band, and no "unknown" as a step time. */
export function plainUnknowns(draft: GuideDraft): GuideDraft {
  type Stage = GuideDraft['tracks'][number]['stages']['own_account'];
  const stage = (s: Stage): Stage => {
    if (s.band === 'not_applicable') return s;
    // Only an unknown band gets the word; any other band's blank is stored as "Not found." (assemble), and the page says what is missing.
    const bare = BARE_UNKNOWN.test(s.time.text) || !s.time.text.trim();
    const text = bare ? (s.band === 'unknown' ? 'unknown' : '') : s.time.text.replace(/^\s*unknown\s*[:.;,-]\s+(\S)/i, (_, c: string) => c.toUpperCase());
    return { ...s, time: { ...s.time, text } };
  };
  return {
    ...draft,
    tracks: draft.tracks.map((t) => ({ ...t, stages: { own_account: stage(t.stages.own_account), limited: stage(t.stages.limited), unlimited: stage(t.stages.unlimited) } })),
    steps: draft.steps.map((s) => (BARE_UNKNOWN.test(s.time) ? { ...s, time: '' } : s)),
  };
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
  /\b(?:no|not|without|lacks?|(?:does|do|did)(?: not|n['’]t)(?:\s+(?:offer|provide|have|ship|include))?)\s+(?:(?:a|an|any|the)\s+)?(?:composio[- ]?)?managed(?:\s+oauth)?(?:\s+app)?\b|\b(?:composio[- ]?)?managed(?:\s+oauth)?\s+app\s+(?:is|are)(?:\s+not|n['’]t)\s+(?:available|offered|provided)\b|\bnot (?:in|on) composio\b/gi;

/**
 * Drops every step that names what the app's Composio status rules out. The whole step goes: its other sentences can
 * lean on the one that broke the rule ("Confirm the auth config form shows the same one").
 */
export function fitComposio(draft: GuideDraft, status: Status, log: Deps['log']): GuideDraft {
  const ruled = RULED_OUT[status];
  if (!ruled) return draft;
  const steps = draft.steps.filter((s) => {
    if (!ruled.test(s.claim.text.replace(NEGATED, ' '))) return true;
    log('step does not fit the Composio status, dropped it', { status, text: s.claim.text });
    return false;
  });
  return { ...draft, steps };
}

export async function writeDraft(input: WriteInput, deps: Deps): Promise<{ draft: GuideDraft; costUsd: number }> {
  const content = JSON.stringify({
    app: input.app,
    composio_status: input.composio_status,
    claims: input.claims.map(({ id, section, level, text }) => ({
      id,
      section,
      level,
      text,
    })),
    not_found: input.notFound.map(({ section, what }) => ({ section, what })),
  });
  let cost = 0;
  try {
    for (const max_tokens of [32000, 64000]) {
      const message = await deps.anthropic.beta.messages
        .stream({
          model: MODELS.writer,
          max_tokens,
          betas: [BETAS.fallback],
          fallbacks: 'default',
          thinking: { type: 'adaptive' },
          output_config: { effort: 'medium', format: FORMAT },
          system: WRITE_PROMPT,
          messages: [{ role: 'user', content }],
        })
        .finalMessage();
      cost += costUsd(PRICES[message.model] ? message.model : MODELS.writer, message.usage);

      if (message.stop_reason === 'refusal') throw new RunError('The model declined to write a guide for this provider.', false);
      if (message.stop_reason === 'max_tokens') {
        deps.log('writer hit max_tokens', { max_tokens });
        continue;
      }
      const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        deps.log('writer returned text that is not JSON', {
          text: text.slice(0, 500),
        });
        throw new RunError(FAILED, true);
      }
      const parsed = GuideDraft.safeParse(json);
      if (!parsed.success) {
        deps.log('writer output failed GuideDraft', {
          error: parsed.error.message,
        });
        throw new RunError(FAILED, true);
      }
      return {
        draft: fitComposio(plainUnknowns(keepNumbers(parsed.data, input.claims, deps.log)), input.composio_status, deps.log),
        costUsd: cost,
      };
    }
    throw new RunError(FAILED, true);
  } catch (err) {
    throw withCost(err, cost);
  }
}
