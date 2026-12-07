import { BetaMessageStream } from '@anthropic-ai/sdk/lib/BetaMessageStream';
import type Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RunEvent } from '../shared/events';
import { Guide } from '../shared/guide';
import { RunError, runGuide } from './run';

const recorded = readFileSync(new URL('./fixtures/research-slack.jsonl', import.meta.url), 'utf8');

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
const draft = (tracks = 1) => ({
  summary: dc('Easy to start, slow to list.', ['c13', 'c14']),
  tracks: Array.from({ length: tracks }, () => ({
    name: 'Default scopes',
    scopes: ['channels:history'],
    difficulty: 'review_for_public_use',
    cost_to_unlimited: 'none',
    stages: { own_account: stage('minutes', ['c2']), limited: stage('minutes', ['c5']), unlimited: stage('months', ['c17']) },
    traction_gate: [dc('10 active workspaces first.', ['c13'])],
  })),
  composio: { today: dc('Use the managed app.', ['c24']), move_when: dc('When you need your branding.', ['c1']), own_vs_managed: dc('Moving forces reconnects.', []) },
  cost: [], listing: [dc('Unlisted apps show a warning.', ['c10'])], customer_approval: [], steps: [], requirements: [], gotchas: [dc('Unknown ref.', ['c999'])], upcoming: [], blockers: [], agent_can: [],
});

function setup(turns: string[]) {
  const order: string[] = [];
  const events: RunEvent[] = [];
  const logs: string[] = [];
  let t = Date.parse('2026-12-06T12:00:00Z');
  const anthropic = {
    beta: {
      messages: {
        stream: () => {
          order.push('api');
          const body = turns.shift()!;
          return BetaMessageStream.fromReadableStream(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(body)), c.close()) }));
        },
      },
    },
  } as unknown as Anthropic;
  const deps = { anthropic, fetch: async () => new Response('', { status: 503 }), now: () => (t += 1000), log: (m: string, d?: unknown) => void logs.push(m + ' ' + JSON.stringify(d ?? '')) };
  const sink = (e: RunEvent) => {
    RunEvent.parse(e);
    order.push(e.type);
    events.push(e);
  };
  return { deps, sink, order, events, logs };
}

describe('runGuide', () => {
  it('sends started and composio before any API call, then research, guide and done', async () => {
    const s = setup([recorded, writerReply(draft())]);
    const guide = await runGuide('slack', s.sink, s.deps);
    expect(s.order.slice(0, 3)).toEqual(['started', 'composio', 'api']);
    expect(s.events[0]).toEqual({ type: 'started', query: 'slack', slug: 'slack', app: 'Slack' });
    expect(s.events[1]).toEqual({ type: 'composio', status: 'managed_caveat', toolkit: 'slack' });
    const types = s.events.map((e) => e.type);
    expect(types.indexOf('guide')).toBeGreaterThan(types.lastIndexOf('claim'));
    expect(types.at(-1)).toBe('done');
    expect(types.filter((t) => t === 'error')).toEqual([]);
    expect(() => Guide.parse(guide)).not.toThrow();
    expect(guide.meta).toMatchObject({ slug: 'slack', badge: 'agent_generated', checked_on: '2026-12-06', run: { model: 'claude-sonnet-5-5' } });
    expect(guide.body.summary.level).toBe('docs');
    // c1 sits in section summary but names Composio, so the Composio docs page counts as official
    expect(guide.body.composio.move_when.level).toBe('docs');
    // c10 cites only the Composio page for a fact about Slack, so it stays community
    expect(guide.body.listing[0].level).toBe('community');
    expect(guide.meta.official_domains).toEqual(['docs.slack.dev', 'api.slack.com', 'slack.com', 'docs.composio.dev']);
    expect(guide.body.gotchas[0]).toMatchObject({ level: 'unverified', verify: 'no_source' });
    const done = s.events.at(-1) as Extract<RunEvent, { type: 'done' }>;
    expect(done.cost_usd).toBeCloseTo(guide.meta.run.cost_usd, 9);
    expect(done.verified.m).toBeGreaterThan(0);
  });

  it('a writer refusal sends one error event, not retryable, and rethrows with the cost of both calls', async () => {
    const s = setup([recorded, writerReply('', 'refusal')]);
    const err = await runGuide('slack', s.sink, s.deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.retryable).toBe(false);
    // research (the recorded run, 0.1685) plus the refused writer call (4000 in, 3000 out at 2 / 10 per million)
    expect(err.cost_usd).toBeCloseTo(0.1685 + 0.038, 3);
    const errors = s.events.filter((e) => e.type === 'error');
    expect(errors).toEqual([{ type: 'error', message: 'The model declined to write a guide for this provider.', retryable: false }]);
    expect(s.events.some((e) => e.type === 'guide')).toBe(false);
  });

  it('a guide that fails Guide validation sends a plain error and logs the Zod message', async () => {
    const s = setup([recorded, writerReply(draft(0))]);
    const err = await runGuide('slack', s.sink, s.deps).catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.cost_usd).toBeCloseTo(0.1685 + 0.038, 3);
    const errors = s.events.filter((e) => e.type === 'error');
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ retryable: true });
    expect(JSON.stringify(errors)).not.toMatch(/tracks/);
    expect(s.logs.some((l) => l.includes('1 to 4 tracks'))).toBe(true);
  });

  it('a query that does not normalise sends an error without calling the API', async () => {
    const s = setup([]);
    await expect(runGuide('   ', s.sink, s.deps)).rejects.toThrow();
    expect(s.order).toEqual(['error']);
    expect(s.events[0]).toEqual({ type: 'error', message: 'Type an app name or a URL.', retryable: false });
  });
});

describe('runGuide, second research attempt (T27)', () => {
  const linkedin = readFileSync(new URL('./fixtures/research-linkedin-quotes.jsonl', import.meta.url), 'utf8');
  // A first attempt whose claim lines have no citation: research() restarts with the quotes request (the LinkedIn recording, c6-c25).
  const uncited = writerReply('').replace('"delta":{"type":"text_delta","text":""}', '"delta":{"type":"text_delta","text":"C|gotchas|F1.\\nC|gotchas|F2.\\nC|gotchas|F3.\\nC|gotchas|F4.\\nC|gotchas|F5."}');
  const linkedinDraft = () => ({
    ...draft(),
    // 9 is in neither c6's text nor its proven quote, so the number guard puts back the research text
    summary: dc('Composio requests 9 LinkedIn scopes by default.', ['c6']),
    tracks: [{ ...draft().tracks[0], name: 'Default scopes', scopes: ['openid'], stages: { own_account: stage('minutes', ['c14']), limited: stage('minutes', ['c13']), unlimited: stage('minutes', ['c13']) }, traction_gate: [] }],
    composio: { today: dc('Use the managed app.', ['c7']), move_when: dc('When you need your branding.', ['c8']), own_vs_managed: dc('Moving forces reconnects.', []) },
    listing: [dc('Composio says your own app needs every scope you request.', ['c18'])],
    gotchas: [],
  });

  it('writes, guards and verifies a guide from the claims the quotes request proved', async () => {
    const s = setup([uncited, linkedin, writerReply(linkedinDraft())]);
    const guide = await runGuide('linkedin', s.sink, s.deps);
    expect(s.events.filter((e) => e.type === 'restart')).toHaveLength(1);
    expect(s.events.at(-1)?.type).toBe('done');
    expect(s.logs.some((l) => l.startsWith('research sources') && l.includes('"quote_on_fetched_page":9'))).toBe(true);
    // the number guard ran on the second path's claims: c6's research text replaces the invented number
    expect(guide.body.summary.text).toBe("Composio's default LinkedIn auth config requests openid, profile, email and w_member_social.");
    expect(s.logs.some((l) => l.includes('number'))).toBe(true);
    // a claim proven by a quote on the Composio page gets its level from the usual rules, and the verifier sees it
    expect(guide.body.summary).toMatchObject({ level: 'docs' });
    expect(guide.body.listing[0]).toMatchObject({ level: 'docs' });
    expect(guide.body.summary.verify).toBeDefined();
    expect(guide.body.summary.verify).not.toBe('no_source');
  });
});
