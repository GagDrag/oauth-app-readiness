// The agent function as a Node (req, res) listener: Vercel's Node launcher (fn/vercel.ts) and the local server (fn/serve.ts) both use it.
import Anthropic from '@anthropic-ai/sdk';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { handle, runWith, type FnDeps } from './handler';

const log = (message: string, data?: unknown) => console.log(JSON.stringify({ message, data }));

/** run is the real agent unless a test passes a fake. Reads ANTHROPIC_API_KEY, RUN_SECRET and WORKER_URL from process.env. */
export function listener(waitUntil: FnDeps['waitUntil'], run?: FnDeps['run']) {
  const deps: FnDeps = {
    run: run ?? ((query, sink) => runWith({ anthropic: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }), fetch: (i, init) => fetch(i, init), now: () => Date.now(), log })(query, sink)),
    fetch: (i, init) => fetch(i, init),
    waitUntil,
    log,
  };
  return async (req: IncomingMessage, res: ServerResponse) => {
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
    const method = req.method ?? 'GET';
    const body = method === 'GET' || method === 'HEAD' ? undefined : (Readable.toWeb(req) as ReadableStream<Uint8Array>);
    const request = new Request(new URL(req.url ?? '/', 'http://fn.local'), { method, headers, body, duplex: 'half' } as RequestInit);
    const response = await handle(request, process.env, deps);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (!response.body) return void res.end();
    // A client that goes away ends the pipe; the run itself goes on under waitUntil and still settles.
    await pipeline(Readable.fromWeb(response.body as import('node:stream/web').ReadableStream), res).catch(() => {});
  };
}
