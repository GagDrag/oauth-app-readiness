// The link between the Worker and the agent function: a shared secret in a header, compared in constant time, and capped bodies.

export const SECRET_HEADER = 'x-run-secret';
export const SETTLE_PATH = '/api/_internal/settle';

const enc = new TextEncoder();

/** True when given equals want. Runs over every byte of want whatever the input, so the time does not show where they differ. */
export function sameSecret(given: string | null, want: string): boolean {
  const a = enc.encode(given ?? '');
  const b = enc.encode(want);
  let diff = a.byteLength ^ b.byteLength;
  for (let i = 0; i < b.byteLength; i++) diff |= b[i] ^ (a[i] ?? 0);
  return b.byteLength > 0 && diff === 0;
}

/** The body as text, or null when it is over max bytes (by content-length or by what arrives). */
export async function readCapped(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > max) return null;
  const raw = await request.text();
  return enc.encode(raw).byteLength > max ? null : raw;
}
