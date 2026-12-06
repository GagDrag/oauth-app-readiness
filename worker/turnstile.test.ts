import { describe, expect, it } from 'vitest';
import { verifyTurnstile } from './turnstile';

const reply = (body: unknown, status = 200) => (async () => Response.json(body, { status })) as typeof fetch;

describe('verifyTurnstile', () => {
  it('passes when siteverify says success', async () => {
    let sent: URLSearchParams | undefined;
    const fetch = (async (_url: string, init: RequestInit) => {
      sent = init.body as URLSearchParams;
      return Response.json({ success: true, action: 'generate' });
    }) as typeof globalThis.fetch;
    expect(await verifyTurnstile('token', 'secret', '203.0.113.7', fetch)).toBe(true);
    expect(sent?.get('secret')).toBe('secret');
    expect(sent?.get('response')).toBe('token');
    expect(sent?.get('remoteip')).toBe('203.0.113.7');
  });
  it('fails when the token was made for another action', async () => {
    expect(await verifyTurnstile('token', 'secret', '', reply({ success: true, action: 'login' }))).toBe(false);
  });
  it("accepts Cloudflare's always-pass test secret, whose answer has no action", async () => {
    const test = '1x0000000000000000000000000000000AA';
    expect(await verifyTurnstile('XXXX.DUMMY.TOKEN.XXXX', test, '', reply({ success: true, hostname: 'example.com' }))).toBe(true);
    expect(await verifyTurnstile('XXXX.DUMMY.TOKEN.XXXX', test, '', reply({ success: true, action: 'login' }))).toBe(false);
  });
  it('fails a success with no action from a real secret', async () => {
    expect(await verifyTurnstile('token', 'secret', '', reply({ success: true }))).toBe(false);
    expect(await verifyTurnstile('token', 'secret', '', reply({ success: true, metadata: { result_with_testing_key: true } }))).toBe(false);
  });
  it('fails when siteverify says no', async () => {
    expect(await verifyTurnstile('token', 'secret', '', reply({ success: false, 'error-codes': ['invalid-input-response'] }))).toBe(false);
  });
  it('fails on a network error', async () => {
    const down = (async () => {
      throw new TypeError('network down');
    }) as typeof fetch;
    expect(await verifyTurnstile('token', 'secret', '', down)).toBe(false);
  });
  it('fails on a non-2xx reply', async () => {
    expect(await verifyTurnstile('token', 'secret', '', reply({ success: true, action: 'generate' }, 500))).toBe(false);
  });
  it('fails without calling siteverify when the token is missing or too long', async () => {
    const never = (async () => {
      throw new Error('should not be called');
    }) as typeof fetch;
    expect(await verifyTurnstile(undefined, 'secret', '', never)).toBe(false);
    expect(await verifyTurnstile('', 'secret', '', never)).toBe(false);
    expect(await verifyTurnstile('x'.repeat(2049), 'secret', '', never)).toBe(false);
  });
});
