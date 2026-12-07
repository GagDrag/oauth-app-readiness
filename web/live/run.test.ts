import { describe, expect, it } from 'vitest';
import fixture from '../../shared/fixtures/run-events.sample.jsonl?raw';
import { RunEvent, toSse } from '../../shared/events';
import { startRun } from './run';

const events = fixture
  .split('\n')
  .filter(Boolean)
  .map((line) => RunEvent.parse(JSON.parse(line)));
const sse = (chunks: string[]) =>
  new Response(
    new ReadableStream({
      start(c) {
        for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk));
        c.close();
      },
    }),
    { headers: { 'content-type': 'text/event-stream' } },
  );
const replying = (res: Response | Error) => (async () => {
  if (res instanceof Error) throw res;
  return res;
}) as unknown as typeof fetch;
async function run(res: Response | Error) {
  const seen: RunEvent[] = [];
  const outcome = await startRun(replying(res), 'slack', 'token', (e) => seen.push(e));
  return { outcome, seen };
}

describe('startRun', () => {
  it('reads every event of a whole run and reports it finished', async () => {
    const { outcome, seen } = await run(sse(events.map(toSse)));
    expect(outcome).toEqual({ kind: 'finished' });
    expect(seen).toEqual(events);
  });

  it('joins frames split across chunks', async () => {
    const text = events.map(toSse).join('');
    const { outcome, seen } = await run(sse(text.match(/[\s\S]{1,37}/g)!));
    expect(outcome).toEqual({ kind: 'finished' });
    expect(seen).toHaveLength(events.length);
  });

  it('reads a last frame that has no blank line after it', async () => {
    const text = events.map(toSse).join('').trimEnd();
    const { outcome, seen } = await run(sse([text]));
    expect(outcome).toEqual({ kind: 'finished' });
    expect(seen.at(-1)?.type).toBe('done');
  });

  it('reports a stream that ends without done or error as stopped, keeping what arrived', async () => {
    const cut = events.findIndex((e) => e.type === 'guide') + 1;
    const { outcome, seen } = await run(sse(events.slice(0, cut).map(toSse)));
    expect(outcome).toEqual({ kind: 'stopped' });
    expect(seen).toHaveLength(cut);
  });

  it('counts an error event as the end of the run', async () => {
    const { outcome } = await run(sse([toSse(events[0]), toSse({ type: 'error', message: 'The run failed.', retryable: true })]));
    expect(outcome).toEqual({ kind: 'finished' });
  });

  it('reports a frame it cannot read as stopped', async () => {
    const { outcome, seen } = await run(sse([toSse(events[0]), 'event: claim\ndata: {not json}\n\n']));
    expect(outcome).toEqual({ kind: 'stopped' });
    expect(seen).toHaveLength(1);
  });

  it('opens a cached guide', async () => {
    expect((await run(Response.json({ slug: 'slack', cached: true }))).outcome).toEqual({ kind: 'cached', slug: 'slack' });
  });

  it('reads a 409 with and without a slug', async () => {
    expect((await run(Response.json({ slug: 'slack' }, { status: 409 }))).outcome).toEqual({ kind: 'busy', slug: 'slack' });
    expect((await run(Response.json({}, { status: 409 }))).outcome).toEqual({ kind: 'busy', slug: null });
    expect((await run(new Response('not json', { status: 409 }))).outcome).toEqual({ kind: 'busy', slug: null });
  });

  it('sends keep only as the caller says, and reads a did_you_mean refusal as the question', async () => {
    const bodies: unknown[] = [];
    const fetching = (async (_: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return Response.json({ error: 'did_you_mean', message: 'Did you mean Notion? Reload the page to choose.', name: 'Notion', typed: 'notionn' }, { status: 400 });
    }) as unknown as typeof fetch;
    expect(await startRun(fetching, 'notionn', 'token', () => {})).toEqual({ kind: 'did_you_mean', name: 'Notion' });
    await startRun(fetching, 'notionn', 'token', () => {}, true);
    expect(bodies).toEqual([{ query: 'notionn', turnstile: 'token', keep: false }, { query: 'notionn', turnstile: 'token', keep: true }]);
    expect((await run(Response.json({ error: 'bad_query', message: 'x' }, { status: 400 }))).outcome).toEqual({ kind: 'refused', status: 400 });
    expect((await run(new Response('not json', { status: 400 }))).outcome).toEqual({ kind: 'refused', status: 400 });
  });

  it('passes on other refusals and a failed request', async () => {
    expect((await run(Response.json({ error: 'paused' }, { status: 503 }))).outcome).toEqual({ kind: 'refused', status: 503 });
    expect((await run(new Error('offline'))).outcome).toEqual({ kind: 'offline' });
  });
});
