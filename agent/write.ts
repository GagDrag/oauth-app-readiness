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

// Each number with the word after it ("10 business"), lower-case; "1,000" and "1000" are the same number.
const numbers = (s: string) =>
  [...s.toLowerCase().matchAll(/(\d+(?:[.,]\d+)*)(?:[\s-]+([a-z]+))?/g)].map(([, n, w]) => [String(Number(n.replace(/,/g, ''))), w]);
const withWord = (s: string) => numbers(s).map(([n, w]) => (w ? `${n} ${w}` : n));

/**
 * The writer must not change facts: every number in a draft claim, with the word after it, must appear in the text or
 * cited quotes of the research claims it references ("10 days" fails against "10 business days"). If one does not,
 * the draft text is replaced by those claims' text, unchanged.
 */
export function keepNumbers(draft: GuideDraft, claims: ResearchClaim[], log: Deps['log']): GuideDraft {
  const byId = new Map(claims.map((c) => [c.id, c]));
  return mapDraftClaims(draft, (dc: DraftClaim) => {
    const used = dc.refs.flatMap((r) => byId.get(r) ?? []);
    if (used.length === 0) return dc; // no refs: shown as Unverified anyway
    const sources = used.flatMap((c) => [c.text, ...c.citations.map((x) => x.cited_text)]);
    const known = new Set([...sources.flatMap(withWord), ...sources.flatMap(numbers).map(([n]) => n)]);
    const missing = withWord(dc.text).filter((n) => !known.has(n));
    if (missing.length === 0) return dc;
    const text = used.map((c) => c.text).join(' ');
    log('writer changed a number, kept the research text', {
      refs: dc.refs,
      missing,
      from: dc.text,
      to: text,
    });
    return { ...dc, text };
  }) as GuideDraft;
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
        draft: keepNumbers(parsed.data, input.claims, deps.log),
        costUsd: cost,
      };
    }
    throw new RunError(FAILED, true);
  } catch (err) {
    throw withCost(err, cost);
  }
}
