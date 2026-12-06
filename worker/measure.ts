// TEMPORARY (CPU measurement after ADR 0011). Starts a run through the same path as POST /api/generate (limits, reserve, proxy
// to the agent function), skipping only Turnstile and the per-IP limit, so wrangler tail shows the Worker's CPU for the proxy and
// settle requests. Answers 404 unless the MEASURE_TOKEN secret is set and given as a bearer token.
// Delete this file, the route and the secret after the measurement.
import { readCapped, sameSecret } from '../shared/internal';
import { normalise, type Normalised } from '../shared/slug';

type Start = (n: Exclude<Normalised, { error: string }>, ipHash: string) => Promise<Response>;

export async function measure(request: Request, env: { MEASURE_TOKEN?: string }, start: Start): Promise<Response> {
  const token = env.MEASURE_TOKEN;
  if (!token || !sameSecret(request.headers.get('authorization'), `Bearer ${token}`)) return Response.json({ error: 'Not found.' }, { status: 404 });
  let app: unknown;
  try {
    app = (JSON.parse((await readCapped(request, 4096)) ?? '') as { app?: unknown }).app;
  } catch {
    app = undefined;
  }
  const n = normalise(typeof app === 'string' ? app : '');
  if ('error' in n) return Response.json({ error: n.error }, { status: 400 });
  // A fresh IP hash per call, so the per-IP limit never applies. The daily cap, the reserve and the one-run-per-slug rule still do.
  return start(n, `measure-${crypto.randomUUID()}`);
}
