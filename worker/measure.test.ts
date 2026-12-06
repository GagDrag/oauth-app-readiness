import { describe, expect, it } from 'vitest';
import { measure } from './measure';

// TEMPORARY with the route.
describe('the measure route', () => {
  const post = (body: unknown, auth?: string) =>
    new Request('https://x.example/api/_measure', { method: 'POST', headers: auth ? { authorization: auth } : {}, body: JSON.stringify(body) });
  const spy = () => {
    const started: { slug: string; app: string; ipHash: string }[] = [];
    return { started, start: async (n: { slug: string; app: string }, ipHash: string) => (started.push({ slug: n.slug, app: n.app, ipHash }), new Response('stream')) };
  };

  it('answers 404 without the token, with a wrong one, or when no token is set', async () => {
    const s = spy();
    for (const [auth, token] of [[undefined, 't0ken'], ['Bearer nope', 't0ken'], ['t0ken', 't0ken'], ['Bearer t0ken', undefined]] as const) {
      expect((await measure(post({ app: 'Slack' }, auth), { MEASURE_TOKEN: token }, s.start)).status).toBe(404);
    }
    expect(s.started).toEqual([]);
  });

  it('starts a run through the normal path with a fresh IP hash each time, so only the per-IP limit is skipped', async () => {
    const s = spy();
    const res = await measure(post({ app: 'Slack' }, 'Bearer t0ken'), { MEASURE_TOKEN: 't0ken' }, s.start);
    await measure(post({ app: 'Slack' }, 'Bearer t0ken'), { MEASURE_TOKEN: 't0ken' }, s.start);
    expect(await res.text()).toBe('stream');
    expect(s.started.map((r) => [r.slug, r.app])).toEqual([['slack', 'Slack'], ['slack', 'Slack']]);
    expect(s.started[0].ipHash).toMatch(/^measure-/);
    expect(s.started[0].ipHash).not.toBe(s.started[1].ipHash);
  });

  it('refuses a bad app name', async () => {
    const s = spy();
    for (const body of [{}, { app: '' }, { app: 'x'.repeat(101) }]) expect((await measure(post(body, 'Bearer t0ken'), { MEASURE_TOKEN: 't0ken' }, s.start)).status).toBe(400);
    expect(s.started).toEqual([]);
  });
});
