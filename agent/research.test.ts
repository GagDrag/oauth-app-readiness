import { BetaMessageStream } from '@anthropic-ai/sdk/lib/BetaMessageStream';
import type Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RunEvent } from '../shared/events';
import { SUBJECTS, type Subject } from './prompts/research';
import { research, toolkitPageUrl } from './research';

const body = (ndjson: string) =>
  new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode(ndjson));
      c.close();
    },
  });

/**
 * A fake client that replays recorded turns per research call and keeps the params it got. Turns given as a list go to the
 * provider call; the Composio call then gets one empty, unpriced turn.
 */
function fakeClient(turns: string[] | Partial<Record<Subject, string[]>>) {
  const queues: Partial<Record<Subject, string[]>> = Array.isArray(turns) ? { provider: turns, composio: [idle()] } : turns;
  const calls: any[] = [];
  const anthropic = {
    beta: {
      messages: {
        stream: (params: any) => {
          const subject: Subject = String(params.messages[0].content).includes(SUBJECTS.composio) ? 'composio' : 'provider';
          calls.push({ subject, ...structuredClone(params) });
          const next = queues[subject]?.shift();
          if (!next) throw new Error(`no more recorded turns for ${subject}`);
          return BetaMessageStream.fromReadableStream(body(next));
        },
      },
    },
  } as unknown as Anthropic;
  return { anthropic, calls };
}

async function run(turns: string[] | Partial<Record<Subject, string[]>>, query = 'slack', toolkit = 'slack') {
  const events: RunEvent[] = [];
  const logs: string[] = [];
  const { anthropic, calls } = fakeClient(turns);
  const result = await research({ query, app: query, toolkit, toolkitPageUrl: toolkitPageUrl(toolkit) }, (e) => void events.push(e), {
    anthropic,
    fetch,
    now: Date.now,
    log: (m) => void logs.push(m),
  });
  return { events, result, calls, logs };
}

// Builds the raw stream events of one turn from finished blocks, the way the API streams them.
function turn(blocks: any[], stop: string, searches = 0, paid = true) {
  const n = (x: number) => (paid ? x : 0);
  const ev: unknown[] = [
    {
      type: 'message_start',
      message: { id: 'msg_x', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [], container: null, stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
    },
  ];
  blocks.forEach((b, index) => {
    if (b.type === 'server_tool_use') {
      ev.push({ type: 'content_block_start', index, content_block: { ...b, input: {} } });
      ev.push({ type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } });
    } else if (b.type === 'text') {
      ev.push({ type: 'content_block_start', index, content_block: { type: 'text', text: '', ...(b.citations ? { citations: [] } : {}) } });
      if (b.text) ev.push({ type: 'content_block_delta', index, delta: { type: 'text_delta', text: b.text } });
      for (const citation of b.citations ?? []) ev.push({ type: 'content_block_delta', index, delta: { type: 'citations_delta', citation } });
    } else if (b.type === 'thinking') {
      ev.push({ type: 'content_block_start', index, content_block: { type: 'thinking', thinking: '', signature: '' } });
      ev.push({ type: 'content_block_delta', index, delta: { type: 'thinking_delta', thinking: b.thinking } });
      ev.push({ type: 'content_block_delta', index, delta: { type: 'signature_delta', signature: 'sig' } });
    } else ev.push({ type: 'content_block_start', index, content_block: b });
    ev.push({ type: 'content_block_stop', index });
  });
  ev.push({
    type: 'message_delta',
    delta: { stop_reason: stop, stop_sequence: null, container: { id: 'container_1', expires_at: '2026-12-06T18:00:00Z' } },
    usage: { input_tokens: n(100), output_tokens: n(200), cache_read_input_tokens: n(1000), cache_creation_input_tokens: n(500), server_tool_use: { web_search_requests: searches, web_fetch_requests: 0 } },
  });
  ev.push({ type: 'message_stop' });
  return ev.map((e) => JSON.stringify(e)).join('\n') + '\n';
}
const idle = () => turn([], 'end_turn', 0, false);

const searchUse = { type: 'server_tool_use', id: 'srv_1', name: 'web_search', input: { query: 'acme oauth review' } };
const searchResult = { type: 'web_search_tool_result', tool_use_id: 'srv_1', content: [{ type: 'web_search_result', url: 'https://docs.acme.com/oauth', title: 'OAuth', encrypted_content: 'x', page_age: null }] };
const fetchUse = { type: 'server_tool_use', id: 'srv_2', name: 'web_fetch', input: { url: 'https://acme.com/blocked' } };
const fetchFail = { type: 'web_fetch_tool_result', tool_use_id: 'srv_2', content: { type: 'web_fetch_tool_result_error', error_code: 'url_not_accessible' } };
const searchCite = { type: 'web_search_result_location', url: 'https://docs.acme.com/oauth', title: 'OAuth', encrypted_index: 'x', cited_text: 'Apps need review before public use.' };

describe('research, recorded Slack run', () => {
  const recorded = readFileSync(new URL('./fixtures/research-slack.jsonl', import.meta.url), 'utf8');

  it('streams search, read, read_failed, claim and not_found events in order', async () => {
    const { events } = await run([recorded]);
    const types = events.map((e) => e.type);
    expect(types.slice(0, 6)).toEqual(['read', 'read', 'search', 'read_failed', 'search', 'search']);
    expect(types.indexOf('claim')).toBeGreaterThan(types.lastIndexOf('search'));
    expect(types.filter((t) => t === 'claim').length).toBeGreaterThan(20);
    expect(types.filter((t) => t === 'not_found').length).toBeGreaterThan(0);
    expect(events.find((e) => e.type === 'read_failed')).toEqual({ type: 'read_failed', url: 'https://docs.slack.dev/distribution/app-directory-review-guide', code: 'url_not_in_prior_context' });
  });

  it('builds a claim table with levels set by code', async () => {
    const { result } = await run([recorded]);
    expect(result.claims.map((c) => c.id).slice(0, 3)).toEqual(['c1', 'c2', 'c3']);
    expect(result.domains).toContain('docs.slack.dev');
    const levels = new Set(result.claims.map((c) => c.level));
    expect(levels.has('docs')).toBe(true);
    expect(levels.has('tested' as never)).toBe(false);
    for (const c of result.claims) if (c.citations.length === 0) expect(c.level).toBe('unverified');
    // the Composio page was fetched, so its citations resolve to its URL and its text is kept for the verifier
    expect(result.pages.has('https://docs.composio.dev/toolkits/slack.md')).toBe(true);
    expect(result.claims[0].citations[0].url).toBe('https://docs.composio.dev/toolkits/slack.md');
    expect(result.costUsd).toBeGreaterThan(0);
  });
});

describe('research, crafted turns', () => {
  it('maps tool errors to read_failed, thinking updates to progress, and prices searches', async () => {
    const { events, result } = await run(
      [
        turn(
          [
            { type: 'thinking', thinking: 'Looking for the review rules.' },
            searchUse,
            searchResult,
            fetchUse,
            fetchFail,
            { type: 'text', text: 'C|unlimited|Public apps need a review.' },
            { type: 'text', text: '', citations: [searchCite] },
            { type: 'text', text: '\nNF|cost|Review fee|https://acme.com/blocked\nDOMAINS|docs.acme.com' },
          ],
          'end_turn',
          1,
        ),
      ],
      'acme',
      '',
    );
    expect(events).toEqual([
      { type: 'progress', text: 'Looking for the review rules.' },
      { type: 'search', query: 'acme oauth review' },
      { type: 'read', url: 'https://acme.com/blocked' },
      { type: 'read_failed', url: 'https://acme.com/blocked', code: 'url_not_accessible' },
      { type: 'claim', id: 'c1', section: 'unlimited', text: 'Public apps need a review.', citations: [{ url: 'https://docs.acme.com/oauth', cited_text: 'Apps need review before public use.' }] },
      { type: 'not_found', section: 'cost', what: 'Review fee', checked: ['https://acme.com/blocked'] },
    ]);
    expect(result.claims[0].level).toBe('docs');
    expect(result.searches).toBe(1);
    // 100 x 2 + 200 x 10 + 1000 x 0.1 + 500 x 2.5 per million tokens, plus one search at 0.01
    expect(result.costUsd).toBeCloseTo(3550 / 1e6 + 0.01, 8);
  });

  it('resumes a pause_turn with the paused content and the container, and keeps parsing across turns', async () => {
    const { events, calls, result } = await run(
      [
        turn([searchUse, searchResult, { type: 'text', text: 'C|cost|Registering ' }], 'pause_turn', 1),
        turn([{ type: 'text', text: 'is free.\nC|gotchas|Second.' }], 'end_turn'),
      ],
      'acme',
      '',
    );
    const provider = calls.filter((c) => c.subject === 'provider');
    expect(provider).toHaveLength(2);
    expect(provider[1].container).toBe('container_1');
    expect(provider[1].messages).toHaveLength(2);
    expect(provider[1].messages[1].role).toBe('assistant');
    expect(provider[1].messages[1].content.map((b: any) => b.type)).toEqual(['server_tool_use', 'web_search_tool_result', 'text']);
    // both calls started before the provider call resumed: they run in parallel
    expect(calls.map((c) => c.subject)).toEqual(['provider', 'composio', 'provider']);
    expect(result.claims.map((c) => c.text)).toEqual(['Registering is free.', 'Second.']);
    expect(events.filter((e) => e.type === 'claim')).toHaveLength(2);
  });

  it('stops after 3 resumes and keeps what it found', async () => {
    const paused = (i: number) => turn([{ type: 'text', text: `C|cost|Still going ${i}.\n` }], 'pause_turn');
    const { calls, result, logs } = await run([1, 2, 3, 4, 5].map(paused), 'acme', '');
    expect(calls.filter((c) => c.subject === 'provider')).toHaveLength(4);
    expect(result.claims).toHaveLength(4);
    expect(logs.some((l) => l.includes('still paused'))).toBe(true);
  });

  const uncited = () => turn([{ type: 'text', text: Array.from({ length: 5 }, (_, i) => `C|gotchas|Fact ${i}.`).join('\n') }], 'end_turn');
  const cited = () =>
    turn([searchUse, searchResult, { type: 'text', text: 'C|unlimited|Public apps need a review.' }, { type: 'text', text: '', citations: [searchCite] }], 'end_turn', 1);

  it('retries once when no claim line has a citation, keeps the second run and pays for both', async () => {
    const { calls, result, events } = await run([uncited(), cited()], 'acme', '');
    expect(calls.filter((c) => c.subject === 'provider')).toHaveLength(2);
    expect(result.claims).toHaveLength(1);
    // ids continue after the first run's c1-c5, so the live view never sees two claims with one id
    expect(result.claims[0]).toMatchObject({ id: 'c6', level: 'community', text: 'Public apps need a review.' });
    expect(result.costUsd).toBeCloseTo(2 * (3550 / 1e6) + 0.01, 8);
    expect(result.usage.output_tokens).toBe(400);
    const types = events.map((e) => e.type);
    expect(events).toContainEqual({ type: 'restart', reason: 'The sources did not come through. Researching again.' });
    expect(types.indexOf('restart')).toBeGreaterThan(types.lastIndexOf('claim', 4));
    expect(types.indexOf('restart')).toBeLessThan(types.indexOf('search'));
  });

  it('fails with a retryable error when the retry has no citations either', async () => {
    const { RunError } = await import('./run');
    const err = await run([uncited(), uncited()], 'acme', '').catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.retryable).toBe(true);
    expect(err.message).toMatch(/no sources/);
    expect(err.cost_usd).toBeCloseTo(2 * (3550 / 1e6), 8);
  });

  it('a refusal is a RunError that is not retryable and carries the cost of both calls', async () => {
    const { RunError } = await import('./run');
    const err = await run({ provider: [turn([], 'refusal')], composio: [turn([], 'end_turn')] }, 'acme', '').catch((e) => e);
    expect(err).toBeInstanceOf(RunError);
    expect(err.message).toMatch(/declined/);
    expect(err.retryable).toBe(false);
    expect(err.cost_usd).toBeCloseTo(2 * (3550 / 1e6), 8);
  });

  it('drops a claim line cut off by max_tokens', async () => {
    const { result } = await run([turn([{ type: 'text', text: 'C|cost|Registering is free.\nC|cost|Slack requires a security rev' }], 'max_tokens')], 'acme', '');
    expect(result.claims.map((c) => c.text)).toEqual(['Registering is free.']);
    expect(result.dropped).toBe(1);
  });

  it('keeps only the last DOMAINS line and drops shared hosts and public suffixes from it', async () => {
    const { result } = await run(
      [turn([{ type: 'text', text: 'DOMAINS|slack.com\nC|cost|Free.\nDOMAINS|github.io,co.uk,evil.example,docs.composio.dev' }], 'end_turn')],
      'acme',
      '',
    );
    expect(result.domains).toEqual(['evil.example']);
  });

  it('lists docs.composio.dev as official for an app in Composio', async () => {
    const { result } = await run([turn([{ type: 'text', text: 'DOMAINS|slack.com' }], 'end_turn')]);
    expect(result.domains).toEqual(['slack.com', 'docs.composio.dev']);
  });

  it('parses a large run quickly (Workers Free has 10 ms of CPU per request)', async () => {
    const page = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(450); // about 25 KB
    const blocks: any[] = [];
    for (let i = 0; i < 8; i++) {
      blocks.push({ type: 'server_tool_use', id: `f${i}`, name: 'web_fetch', input: { url: `https://docs.acme.com/p${i}` } });
      blocks.push({
        type: 'web_fetch_tool_result',
        tool_use_id: `f${i}`,
        content: { type: 'web_fetch_result', url: `https://docs.acme.com/p${i}`, retrieved_at: null, content: { type: 'document', title: null, citations: { enabled: true }, source: { type: 'text', media_type: 'text/plain', data: page + i } } },
      });
    }
    for (let i = 0; i < 300; i++) {
      blocks.push({ type: 'text', text: `${i ? '\n' : ''}C|gotchas|Fact number ${i}.` });
      blocks.push({ type: 'text', text: '', citations: [{ type: 'char_location', cited_text: 'consectetur adipiscing elit', document_index: i % 8, document_title: null, start_char_index: 0, end_char_index: 10, file_id: null }] });
    }
    const body = turn(blocks, 'end_turn');
    // Our overhead is measured against a plain SDK replay of the same stream, so a slow machine does not fail the test.
    const sdkOnly = async () => {
      const s = BetaMessageStream.fromReadableStream(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(body)), c.close()) }));
      for await (const _ of s);
      await s.finalMessage();
    };
    const time = async (f: () => Promise<unknown>) => {
      let best = Infinity;
      for (let i = 0; i < 4; i++) {
        const t0 = performance.now();
        await f();
        best = Math.min(best, performance.now() - t0);
      }
      return best;
    };
    const sdkMs = await time(sdkOnly);
    const ourMs = await time(() => run([body], 'acme', ''));
    const { result } = await run([body], 'acme', '');
    expect(result.claims).toHaveLength(300);
    expect(result.claims[7].citations[0].url).toBe('https://docs.acme.com/p7');
    // Measured: SDK about 30 ms, ours about 15 ms more. The old page-search lookup added about 500 ms.
    expect(ourMs - sdkMs).toBeLessThan(60);
  });

  it('gives each call the JSON-encoded query and its own questions, and only the Composio call the toolkit page', async () => {
    const { calls } = await run([turn([], 'end_turn')], 'slack', 'slack');
    const msg = (s: Subject) => calls.find((c) => c.subject === s).messages[0].content as string;
    for (const s of ['provider', 'composio'] as const) {
      expect(msg(s)).toContain(JSON.stringify({ query: 'slack', app: 'slack' }));
      expect(msg(s)).toContain(SUBJECTS[s]);
    }
    expect(msg('composio')).toContain('https://docs.composio.dev/toolkits/slack.md');
    expect(msg('provider')).not.toContain('docs.composio.dev');
    // one system prompt for both calls, so the second reads the first one's cache
    expect(calls[0].system).toBe(calls[1].system);
    expect(calls[0].tools.map((t: any) => t.allowed_callers)).toEqual([['direct'], ['direct']]);
  });

  const line = (text: string, cite?: any) => [{ type: 'text', text }, ...(cite ? [{ type: 'text', text: '', citations: [cite] }] : [])];
  const docsCite = (url: string, cited_text = 'The page says so.') => ({ type: 'web_search_result_location', url, title: 't', encrypted_index: 'x', cited_text });

  it('merges both calls: ids stay unique, DOMAINS from both count, a claim both wrote is kept once with both citations', async () => {
    const provider = turn(
      [...line('C|unlimited|Public apps need a review.', docsCite('https://docs.acme.com/review')), ...line('\nC|cost|Review is free.', docsCite('https://dev.acme.com/fees')), { type: 'text', text: '\nDOMAINS|docs.acme.com' }],
      'end_turn',
    );
    const composio = turn(
      [...line('C|scopes|Composio asks for read scopes.', docsCite('https://docs.composio.dev/toolkits/acme.md')), ...line('\nC|limited|Public apps need a review', docsCite('https://docs.acme.com/apps')), { type: 'text', text: '\nDOMAINS|dev.acme.com' }],
      'end_turn',
    );
    const { result, events } = await run({ provider: [provider], composio: [composio] }, 'acme', 'acme');
    const ids = events.flatMap((e) => (e.type === 'claim' ? [e.id] : []));
    expect(new Set(ids).size).toBe(4);
    expect(result.claims.map((c) => c.text)).toEqual(['Public apps need a review.', 'Review is free.', 'Composio asks for read scopes.']);
    expect(result.claims[0].citations.map((c) => c.url)).toEqual(['https://docs.acme.com/review', 'https://docs.acme.com/apps']);
    // dev.acme.com came only from the Composio call's DOMAINS line and still makes the provider call's fee claim docs-level
    expect(result.claims[1].level).toBe('docs');
    expect(result.domains).toEqual(['docs.acme.com', 'dev.acme.com', 'docs.composio.dev']);
  });

  it('retries only the call that came back uncited, and puts the other call\'s claims back after the restart', async () => {
    const composio = turn([...line('C|scopes|Composio asks for read scopes.', docsCite('https://docs.composio.dev/toolkits/acme.md')), { type: 'text', text: '\n' }], 'end_turn');
    const { calls, result, events } = await run({ provider: [uncited(), cited()], composio: [composio] }, 'acme', 'acme');
    expect(calls.map((c) => c.subject).sort()).toEqual(['composio', 'provider', 'provider']);
    expect(result.claims.map((c) => c.text).sort()).toEqual(['Composio asks for read scopes.', 'Public apps need a review.']);
    expect(result.costUsd).toBeCloseTo(3 * (3550 / 1e6) + 0.01, 8);
    // the live view drops every claim on restart, so the Composio claim must be sent again after it
    const afterRestart = events.slice(events.findIndex((e) => e.type === 'restart'));
    expect(afterRestart.filter((e) => e.type === 'claim').map((e: any) => e.text).sort()).toEqual(['Composio asks for read scopes.', 'Public apps need a review.']);
  });

  it('keeps a call that is still uncited after its retry when the other call has citations', async () => {
    const composio = turn([...line('C|scopes|Composio asks for read scopes.', docsCite('https://docs.composio.dev/toolkits/acme.md')), { type: 'text', text: '\n' }], 'end_turn');
    const { result, logs } = await run({ provider: [uncited(), uncited()], composio: [composio] }, 'acme', 'acme');
    expect(result.claims).toHaveLength(6);
    expect(result.claims.filter((c) => c.level === 'unverified')).toHaveLength(5);
    expect(logs.some((l) => l.includes('still no citations'))).toBe(true);
  });
});
