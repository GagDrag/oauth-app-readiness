import { BetaMessageStream } from '@anthropic-ai/sdk/lib/BetaMessageStream';
import type Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Guide } from '../shared/guide';
import type { Deps } from '../agent/run';
import { measureStep, readBody } from './measure-step';

// TEMPORARY with the route: tests for the per-step measurement steps.
const recorded = readFileSync('agent/fixtures/research-slack.jsonl', 'utf8');

function writerReply(body: unknown, stop = 'end_turn') {
  const ev = [
    { type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [], container: null, stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: body === '' ? '' : JSON.stringify(body) } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { input_tokens: 4000, output_tokens: 3000 } },
    { type: 'message_stop' },
  ];
  return ev.map((e) => JSON.stringify(e)).join('\n') + '\n';
}
const dc = (text: string, refs: string[]) => ({ text, refs });
const stage = (band: string, refs: string[]) => ({ band, time: dc('as the docs say', refs), conditions: [] });
const draft = {
  summary: dc('Easy to start, slow to list.', ['c13', 'c14']),
  tracks: [{ name: 'Default scopes', scopes: ['channels:history'], difficulty: 'review_for_public_use', cost_to_unlimited: 'none', stages: { own_account: stage('minutes', ['c2']), limited: stage('minutes', ['c5']), unlimited: stage('months', ['c17']) }, traction_gate: [] }],
  composio: { today: dc('Use the managed app.', ['c24']), move_when: dc('When you need your branding.', ['c1']), own_vs_managed: dc('Moving forces reconnects.', []) },
  cost: [], listing: [], customer_approval: [], steps: [], requirements: [], gotchas: [], upcoming: [], blockers: [], agent_can: [],
};

function deps(turns: string[]): Deps {
  const anthropic = {
    beta: { messages: { stream: () => BetaMessageStream.fromReadableStream(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(turns.shift()!)), c.close()) })) } },
    messages: { parse: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 100 }, parsed_output: { verdicts: [] } }) },
  } as unknown as Anthropic;
  let t = Date.parse('2026-12-06T12:00:00Z');
  return { anthropic, fetch: async () => new Response('', { status: 503 }), now: () => (t += 1000), log: () => {} };
}
async function lines(body: unknown, turns: string[] = []) {
  const out: any[] = [];
  await measureStep(body, deps(turns), (line) => void out.push(JSON.parse(JSON.stringify(line))));
  return out;
}

describe('measureStep', () => {
  it('research streams the run events, then the research result the client passes on', async () => {
    const out = await lines({ mode: 'research', app: 'slack' }, [recorded]);
    expect(out.some((l) => l.type === 'claim')).toBe(true);
    const last = out.at(-1);
    expect(last.research.claims.length).toBeGreaterThan(0);
    expect(typeof last.research.pages).toBe('object');
    expect(last.cost_usd).toBeGreaterThan(0);
  });

  it('write turns a posted research result into a valid guide; verify checks a posted guide', async () => {
    const research = (await lines({ mode: 'research', app: 'slack' }, [recorded])).at(-1).research;
    const written = (await lines({ mode: 'write', app: 'slack', research }, [writerReply(draft)])).at(-1);
    expect(() => Guide.parse(written.guide)).not.toThrow();
    expect(written.guide.meta.slug).toBe('slack');
    expect(written.cost_usd).toBeGreaterThan(0);

    const out = await lines({ mode: 'verify', guide: written.guide, pages: research.pages });
    expect(out.filter((l) => l.type === 'verify').length).toBeGreaterThan(0);
    expect(() => Guide.parse(out.at(-1).guide)).not.toThrow();
    expect(out.at(-1)).toHaveProperty('cost_usd');
  });

  it('full runs the real runGuide and ends with done, cost and seconds', async () => {
    const out = await lines({ mode: 'full', app: 'slack' }, [recorded, writerReply(draft)]);
    expect(out[0]).toMatchObject({ type: 'started', slug: 'slack' });
    expect(out.at(-2).type).toBe('done');
    expect(out.at(-1)).toEqual({ done: true, cost_usd: out.at(-2).cost_usd, seconds: out.at(-2).seconds });
  });

  it('a failed run or a bad body ends with an error line', async () => {
    expect((await lines({ mode: 'full', app: 'slack' }, [recorded, writerReply('', 'refusal')])).at(-1)).toHaveProperty('error');
    expect(await lines({ mode: 'nope' })).toEqual([{ error: expect.any(String) }]);
    expect(await lines({ mode: 'write', app: 'slack' })).toEqual([{ error: expect.any(String) }]);
  });
});

describe('readBody', () => {
  const post = (body: string) => new Request('https://x.example/api/_measure', { method: 'POST', body });
  it('refuses a body over 2 MB, even without content-length', async () => {
    expect(await readBody(post(JSON.stringify({ pages: { a: 'x'.repeat(2 * 1024 * 1024) } })))).toBeNull();
    const told = new Request('https://x.example/', { method: 'POST', headers: { 'content-length': String(3 * 1024 * 1024) }, body: '{}' });
    expect(await readBody(told)).toBeNull();
  });
  it('parses JSON, and gives undefined for anything else', async () => {
    expect(await readBody(post('{"mode":"full"}'))).toEqual({ mode: 'full' });
    expect(await readBody(post('not json'))).toBeUndefined();
  });
});
