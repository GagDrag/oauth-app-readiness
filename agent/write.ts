// Call 2 of the live agent: the claim table in, a guide body draft out (spec section 6 step 5).
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { GuideDraft, type Status } from '../shared/guide';
import { BETAS, costUsd, MODELS, PRICES } from './config';
import { WRITE_PROMPT } from './prompts/write';
import type { NotFound, ResearchClaim } from './research';
import { RunError, type Deps } from './run';

export type WriteInput = { app: string; composio_status: Status; claims: ResearchClaim[]; notFound: NotFound[] };

// Only the schema is sent: we parse the text ourselves so stop_reason is checked before the JSON is.
const { parse: _, ...FORMAT } = betaZodOutputFormat(GuideDraft);
const FAILED = 'The guide could not be written this time. Try again in a few minutes.';

export async function writeDraft(input: WriteInput, deps: Deps): Promise<{ draft: GuideDraft; costUsd: number }> {
  const content = JSON.stringify({
    app: input.app,
    composio_status: input.composio_status,
    claims: input.claims.map(({ id, section, level, text }) => ({ id, section, level, text })),
    not_found: input.notFound.map(({ section, what }) => ({ section, what })),
  });
  let cost = 0;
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

    if (message.stop_reason === 'refusal') throw new RunError('The model declined to write a guide for this app.', false);
    if (message.stop_reason === 'max_tokens') {
      deps.log('writer hit max_tokens', { max_tokens });
      continue;
    }
    const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      deps.log('writer returned text that is not JSON', { text: text.slice(0, 500) });
      throw new RunError(FAILED, true);
    }
    const parsed = GuideDraft.safeParse(json);
    if (!parsed.success) {
      deps.log('writer output failed GuideDraft', { error: parsed.error.message });
      throw new RunError(FAILED, true);
    }
    return { draft: parsed.data, costUsd: cost };
  }
  throw new RunError(FAILED, true);
}
