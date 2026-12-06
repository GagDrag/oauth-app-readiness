// TEMPORARY (T00 spike). Runs one research call and streams its progress, then the result as the last line.
// Answers 404 unless the MEASURE_TOKEN secret is set. Delete this file and its route after the measurement.
import Anthropic from '@anthropic-ai/sdk';
import { researchCall } from '../scripts/measure-call';

export async function measure(request: Request, env: Env & { MEASURE_TOKEN?: string }, ctx: ExecutionContext): Promise<Response> {
  const token = env.MEASURE_TOKEN;
  if (!token) return Response.json({ error: 'Not found.' }, { status: 404 });
  const enc = new TextEncoder();
  const given = enc.encode(request.headers.get('authorization') ?? '');
  const want = enc.encode(`Bearer ${token}`);
  if (given.byteLength !== want.byteLength || !crypto.subtle.timingSafeEqual(given, want)) return Response.json({ error: 'Not found.' }, { status: 404 });
  const { slug, app, model } = await request.json<{ slug: string; app: string; model: string }>();
  const stream = new TextEncoderStream();
  const writer = stream.writable.getWriter();
  const run = researchCall(new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }), model, app, slug, (p) => void writer.write(JSON.stringify(p) + '\n'))
    .then((r) => writer.write(JSON.stringify({ ...r, progress: [] }) + '\n'))
    .catch((err) => writer.write(JSON.stringify({ error: String(err) }) + '\n'))
    .finally(() => writer.close());
  ctx.waitUntil(run);
  return new Response(stream.readable, { headers: { 'content-type': 'application/x-ndjson' } });
}
