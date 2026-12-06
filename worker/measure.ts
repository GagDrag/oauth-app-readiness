// TEMPORARY (CPU measurement). Runs the real guide code, one step per request, so wrangler tail shows each step's CPU time.
// Answers 404 unless the MEASURE_TOKEN secret is set and given as a bearer token. Delete this file, measure-step.ts and the route after the measurement.
import Anthropic from '@anthropic-ai/sdk';
import type { Deps } from '../agent/run';
import { measureStep, readBody } from './measure-step';

export async function measure(request: Request, env: Env & { MEASURE_TOKEN?: string }, ctx: ExecutionContext): Promise<Response> {
  const token = env.MEASURE_TOKEN;
  if (!token) return Response.json({ error: 'Not found.' }, { status: 404 });
  const enc = new TextEncoder();
  const given = enc.encode(request.headers.get('authorization') ?? '');
  const want = enc.encode(`Bearer ${token}`);
  if (given.byteLength !== want.byteLength || !crypto.subtle.timingSafeEqual(given, want)) return Response.json({ error: 'Not found.' }, { status: 404 });
  const body = await readBody(request);
  if (body === null) return Response.json({ error: 'Body over 2 MB.' }, { status: 413 });
  const stream = new TextEncoderStream();
  const writer = stream.writable.getWriter();
  const deps: Deps = {
    anthropic: new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }),
    fetch: (input, init) => fetch(input, init),
    now: () => Date.now(),
    log: (message, data) => console.log(JSON.stringify({ message, data })),
  };
  const run = measureStep(body, deps, (line) => writer.write(JSON.stringify(line) + '\n')).finally(() => writer.close());
  ctx.waitUntil(run);
  return new Response(stream.readable, { headers: { 'content-type': 'application/x-ndjson' } });
}
