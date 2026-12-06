import { BetaMessageStream } from '@anthropic-ai/sdk/lib/BetaMessageStream';
import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { RunError } from './run';
import { writeDraft, type WriteInput } from './write';

// One fake streamed reply per stream() call: a single text block and a stop_reason.
function reply(text: string, stop: string) {
  const ev = [
    { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [], container: null, stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { input_tokens: 1000, output_tokens: 500 } },
    { type: 'message_stop' },
  ];
  return ev.map((e) => JSON.stringify(e)).join('\n') + '\n';
}

function fake(replies: string[]) {
  const calls: any[] = [];
  const logs: [string, unknown][] = [];
  const anthropic = {
    beta: {
      messages: {
        stream: (params: any) => {
          calls.push(params);
          const body = replies.shift()!;
          return BetaMessageStream.fromReadableStream(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(body)), c.close()) }));
        },
      },
    },
  } as unknown as Anthropic;
  return { deps: { anthropic, fetch, now: Date.now, log: (m: string, d?: unknown) => void logs.push([m, d]) }, calls, logs };
}

const input: WriteInput = { app: 'Acme', composio_status: 'own_app_needed', claims: [{ id: 'c1', section: 'cost', level: 'docs', text: 'Free.', citations: [] }], notFound: [] };
const dc = { text: 'x', refs: [] };
const stage = { band: 'unknown', time: dc, conditions: [] };
const validDraft = {
  summary: dc,
  tracks: [{ name: 'Default', scopes: [], difficulty: 'self_serve', cost_to_unlimited: 'none', stages: { own_account: stage, limited: stage, unlimited: stage }, traction_gate: [] }],
  composio: { today: dc, move_when: dc, own_vs_managed: dc },
  cost: [], listing: [], customer_approval: [], steps: [], requirements: [], gotchas: [], upcoming: [], blockers: [], agent_can: [],
};

describe('writeDraft', () => {
  it('returns the parsed draft and the cost, and sends the claim table as JSON with the structured-output schema', async () => {
    const { deps, calls } = fake([reply(JSON.stringify(validDraft), 'end_turn')]);
    const out = await writeDraft(input, deps);
    expect(out.draft).toEqual(validDraft);
    expect(out.costUsd).toBeCloseTo((1000 * 2 + 500 * 10) / 1e6, 9);
    expect(calls[0].output_config.format.type).toBe('json_schema');
    expect(calls[0].tools).toBeUndefined();
    expect(JSON.parse(calls[0].messages[0].content).claims[0]).toEqual({ id: 'c1', section: 'cost', level: 'docs', text: 'Free.' });
  });

  it('a refusal is an error that is not retryable', async () => {
    const { deps } = fake([reply('', 'refusal')]);
    const err = await writeDraft(input, deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.retryable).toBe(false);
  });

  it('max_tokens retries once with a higher limit, then fails', async () => {
    const ok = fake([reply('{"summ', 'max_tokens'), reply(JSON.stringify(validDraft), 'end_turn')]);
    await expect(writeDraft(input, ok.deps)).resolves.toMatchObject({ draft: validDraft });
    expect(ok.calls.map((c) => c.max_tokens)).toEqual([32000, 64000]);

    const bad = fake([reply('{"summ', 'max_tokens'), reply('{"summ', 'max_tokens')]);
    const err = await writeDraft(input, bad.deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(bad.calls).toHaveLength(2);
  });

  it('a body that fails validation is an error; the Zod message goes to the log, not the user', async () => {
    const { deps, logs } = fake([reply(JSON.stringify({ ...validDraft, tracks: 'nope' }), 'end_turn')]);
    const err = await writeDraft(input, deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.message).not.toMatch(/tracks|expected/i);
    expect(JSON.stringify(logs)).toMatch(/tracks/);
  });
});
