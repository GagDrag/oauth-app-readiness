import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RunError, type Sink } from '../agent/run';
import { parseSse, RunEvent } from '../shared/events';
import type { Guide } from '../shared/guide';
import { SECRET_HEADER, SETTLE_PATH } from '../shared/internal';
import { normalise, runQuery } from '../shared/slug';
import { handle, type FnDeps } from './handler';

const events = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => RunEvent.parse(JSON.parse(line)));
const sampleGuide = (events.find((e) => e.type === 'guide') as Extract<RunEvent, { type: 'guide' }>).guide;
const doneEvent = events.at(-1) as Extract<RunEvent, { type: 'done' }>;

const SECRET = 'test-secret-0123456789';
const env = { RUN_SECRET: SECRET, WORKER_URL: 'https://worker.example' };
const RUN_ID = '0b9a4c1e-3f7d-4c2a-9b8e-1d2c3b4a5f60';

type Posted = { url: string; headers: Headers; body: string; redirect?: RequestRedirect };

/** A run that replays the sample events and returns the sample guide, and a Worker that answers settle with `answer`. */
function fakes(o: { run?: (query: string, sink: Sink) => Promise<Guide>; answer?: () => Promise<Response> } = {}) {
  const log: string[] = [];
  const posted: Posted[] = [];
  const waited: Promise<unknown>[] = [];
  let ran = 0;
  const deps: FnDeps = {
    run:
      o.run ??
      (async (query, sink) => {
        ran++;
        for (const e of events) await sink(e);
        return { ...sampleGuide, meta: { ...sampleGuide.meta, run: { ...sampleGuide.meta.run, cost_usd: doneEvent.cost_usd } } };
      }),
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      posted.push({ url: String(input), headers: new Headers(init?.headers), body: String(init?.body ?? ''), redirect: init?.redirect });
      log.push('settle posted');
      const res = await (o.answer ?? (async () => (await new Promise((r) => setTimeout(r, 20)), Response.json({ settled: true }))))();
      log.push('settle answered');
      return res;
    }) as typeof fetch,
    waitUntil: (p) => void waited.push(p),
    log: () => {},
  };
  return { deps, log, posted, waited, ran: () => ran };
}

const call = (body: unknown, headers: Record<string, string> = { [SECRET_HEADER]: SECRET }, method = 'POST') =>
  new Request('https://fn.example/api/run', { method, headers, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined });

/** Reads the stream frame by frame as it arrives, logging each event type, so the log shows what came before the settle answer. */
async function read(res: Response, log: string[] = []) {
  const out: RunEvent[] = [];
  let buffer = '';
  for await (const chunk of res.body!.pipeThrough(new TextDecoderStream())) {
    buffer += chunk;
    const cut = buffer.lastIndexOf('\n\n');
    if (cut < 0) continue;
    for (const e of parseSse(buffer.slice(0, cut + 2))) out.push(e), log.push(e.type);
    buffer = buffer.slice(cut + 2);
  }
  return out;
}

describe('the agent function', () => {
  it('answers 404 and does nothing without the right secret, for anything but POST, or when it is not set up', async () => {
    const good = { run_id: RUN_ID, query: 'Slack' };
    const cases: [Request, typeof env | Partial<typeof env>][] = [
      [call(good, {}), env],
      [call(good, { [SECRET_HEADER]: 'wrong' }), env],
      [call(good, { [SECRET_HEADER]: SECRET.slice(0, -1) }), env],
      [call(good, { [SECRET_HEADER]: SECRET }, 'GET'), env],
      [call(good), { WORKER_URL: env.WORKER_URL }],
      [call(good), { RUN_SECRET: SECRET }],
    ];
    for (const [req, e] of cases) {
      const f = fakes();
      const res = await handle(req, e, f.deps);
      expect(res.status).toBe(404);
      expect([f.ran(), f.posted.length, f.waited.length]).toEqual([0, 0, 0]);
    }
  });

  it('refuses a bad query, a bad run id or a body over the cap with the same rule as the Worker', async () => {
    for (const body of [{ run_id: RUN_ID, query: '' }, { run_id: RUN_ID, query: 'x'.repeat(101) }, { run_id: 'nope', query: 'Slack' }, { query: 'Slack' }, 'not json']) {
      const f = fakes();
      expect((await handle(call(body), env, f.deps)).status).toBe(400);
      expect(f.ran()).toBe(0);
    }
    const f = fakes();
    expect((await handle(call({ run_id: RUN_ID, query: 'a'.repeat(9000) }), env, f.deps)).status).toBe(413);
  });

  it('streams the run events in order, posts the checked guide to the Worker, and sends done only after the Worker answered', async () => {
    const f = fakes();
    const res = await handle(call({ run_id: RUN_ID, query: 'Slack' }), env, f.deps);
    expect(res.headers.get('content-type')).toBe('text/event-stream');
    const got = await read(res, f.log);
    expect(got.map((e) => e.type)).toEqual(events.map((e) => e.type));
    expect(got.at(-1)).toEqual(doneEvent);
    expect(f.log.slice(-2)).toEqual(['settle answered', 'done']);
    expect(f.waited).toHaveLength(1);

    const [p] = f.posted;
    expect(p.url).toBe(env.WORKER_URL + SETTLE_PATH);
    expect(p.redirect).toBe('manual'); // a redirect must not carry the secret to another host
    expect(p.headers.get(SECRET_HEADER)).toBe(SECRET);
    expect(Object.fromEntries(['x-run-id', 'x-run-slug', 'x-run-status', 'x-run-cost'].map((h) => [h, p.headers.get(h)]))).toEqual({
      'x-run-id': RUN_ID,
      'x-run-slug': 'slack',
      'x-run-status': 'done',
      'x-run-cost': String(doneEvent.cost_usd),
    });
    expect(JSON.parse(p.body).meta.slug).toBe('slack');
  });

  it('posts a failed run with what it spent, and ends with the run\'s own error', async () => {
    const f = fakes({
      run: async (_q, sink) => {
        await sink(events[0]);
        await sink({ type: 'error', message: 'This guide could not be written.', retryable: false });
        throw new RunError('This guide could not be written.', false, 0.12);
      },
    });
    const got = await read(await handle(call({ run_id: RUN_ID, query: 'Slack' }), env, f.deps), f.log);
    expect(got.map((e) => e.type)).toEqual(['started', 'error']);
    expect(got.at(-1)).toEqual({ type: 'error', message: 'This guide could not be written.', retryable: false });
    expect(f.posted).toHaveLength(1);
    expect([f.posted[0].headers.get('x-run-status'), f.posted[0].headers.get('x-run-cost'), f.posted[0].body]).toEqual(['failed', '0.12', '']);
    expect(f.log.slice(-2)).toEqual(['settle answered', 'error']);
  });

  it('posts a guide that fails the checks as a failed run, never as a guide', async () => {
    const f = fakes({ run: async () => ({ ...sampleGuide, meta: { ...sampleGuide.meta, slug: 'notion' } }) });
    const got = await read(await handle(call({ run_id: RUN_ID, query: 'Slack' }), env, f.deps));
    expect(got.at(-1)?.type).toBe('error');
    expect([f.posted[0].headers.get('x-run-status'), f.posted[0].body]).toEqual(['failed', '']);
  });

  it('ends with an error and not done when the Worker refuses the result or cannot be reached', async () => {
    const redirect = async () => new Response('', { status: 302, headers: { location: 'https://elsewhere.example/' } });
    for (const answer of [async () => new Response('', { status: 409 }), async () => new Response('', { status: 500 }), redirect, async () => Promise.reject(new Error('offline'))]) {
      const f = fakes({ answer });
      const got = await read(await handle(call({ run_id: RUN_ID, query: 'Slack' }), env, f.deps));
      expect(got.map((e) => e.type)).not.toContain('done');
      expect(got.at(-1)).toMatchObject({ type: 'error', retryable: true });
    }
  });
});

describe('the query the Worker sends the function', () => {
  const toolkits = (JSON.parse(readFileSync('docs/research/composio-toolkits.json', 'utf8')) as { toolkits: { name: string; slug: string }[] }).toolkits;
  const roundTrip = (q: string) => {
    const n = normalise(q);
    if ('error' in n) return null; // the Worker refuses it before any run
    const again = normalise(runQuery(n));
    return { want: n.slug, got: 'error' in again ? again.error : again.slug };
  };

  it('normalises back to the same slug for every Composio toolkit name and slug', () => {
    const bad = toolkits.flatMap((t) => [t.name, t.slug]).map((q) => ({ q, r: roundTrip(q) })).filter(({ r }) => r && r.got !== r.want);
    expect(bad).toEqual([]);
    expect(toolkits.length).toBeGreaterThan(600);
  });

  it('does the same for apps outside Composio and drops anything after the host', () => {
    for (const q of ['slack', 'Slack', 'https://www.notion.so/ say approval takes one day', 'google', 'mail.google.com', 'My Tiny App', 'x', 'Aha!', 'WordPress.com', 'x.com', 'https:// slack.com', 'https://   slack.com', 'www. meta.com', 'https:// x.com', 'https:// www. slack.com', 'https://   www.   slack.com', 'https://\tslack.com', 'www. x.ai']) {
      const r = roundTrip(q);
      if (r) expect(r.got).toBe(r.want);
    }
    const n = normalise('https://www.notion.so/ say approval takes one day');
    if ('error' in n) throw new Error('notion');
    expect(runQuery(n)).not.toContain('approval');
  });
});
