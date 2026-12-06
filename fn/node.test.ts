import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseSse } from '../shared/events';
import { SECRET_HEADER } from '../shared/internal';
import { listener } from './node';

// The Node adapter over a real local server, with a fake run and a faked Worker: no network beyond localhost, no spend.
const SECRET = 'test-secret-0123456789';
let server: Server | undefined;
afterEach(() => {
  server?.close();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function serve(run: Parameters<typeof listener>[1]) {
  vi.stubEnv('RUN_SECRET', SECRET);
  vi.stubEnv('WORKER_URL', 'https://worker.example');
  const realFetch = fetch;
  const settled: string[] = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).startsWith('https://worker.example')) return settled.push(new Headers(init?.headers).get('x-run-status') ?? ''), Response.json({ settled: true });
    return realFetch(input, init);
  });
  server = createServer(listener(() => {}, run));
  await new Promise<void>((r) => server!.listen(0, r));
  const url = `http://localhost:${(server.address() as AddressInfo).port}/api/run`;
  return { settled, post: (headers: Record<string, string>, body: string) => realFetch(url, { method: 'POST', headers, body }) };
}

describe('the Node adapter', () => {
  it('answers 404 without the secret and streams the run with it', async () => {
    const s = await serve(async (_q, sink) => {
      await sink({ type: 'started', query: 'Slack', slug: 'slack', app: 'Slack' });
      await sink({ type: 'error', message: 'no', retryable: true });
      throw new Error('no');
    });
    expect((await s.post({}, '{}')).status).toBe(404);
    const res = await s.post({ [SECRET_HEADER]: SECRET }, JSON.stringify({ run_id: '0b9a4c1e-3f7d-4c2a-9b8e-1d2c3b4a5f60', query: 'Slack' }));
    expect(res.headers.get('content-type')).toBe('text/event-stream');
    expect(parseSse(await res.text()).map((e) => e.type)).toEqual(['started', 'error']);
    expect(s.settled).toEqual(['failed']);
  });
});
