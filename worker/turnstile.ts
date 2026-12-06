// Turnstile siteverify (https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). Fails closed.

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

const ACTION = 'generate'; // the action the home page widget sends

export async function verifyTurnstile(token: unknown, secret: string, ip: string, fetchFn: typeof fetch = fetch): Promise<boolean> {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return false; // 2048 = documented max token length
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetchFn(SITEVERIFY, { method: 'POST', body, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return false;
    const result = (await res.json()) as { success?: unknown; action?: unknown; metadata?: { result_with_testing_key?: unknown } };
    // Cloudflare's test secrets answer without an action; only a test secret can produce that flag, so it adds no way in.
    return result.success === true && (result.action === ACTION || result.metadata?.result_with_testing_key === true);
  } catch {
    return false; // network error, timeout or a body that is not JSON
  }
}
