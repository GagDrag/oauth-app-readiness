import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RunEvent } from '../shared/events';
import { claimsOf, verifiedShare } from '../shared/guide';
import { SECRET_HEADER, SETTLE_PATH } from '../shared/internal';
import worker from './index';

// The Worker routes in Node, over the real migrations in node:sqlite behind a small D1 stand-in, with fetch faked: no network, no spend.
function d1(d: DatabaseSync) {
  const stmt = (sql: string, binds: unknown[] = []) => {
    const exec = () => {
      const s = d.prepare(sql);
      if (/^\s*SELECT/i.test(sql)) return { results: s.all(...(binds as [])), meta: { changes: 0 } };
      return { results: [], meta: { changes: Number(s.run(...(binds as [])).changes) } };
    };
    return {
      bind: (...b: unknown[]) => stmt(sql, b),
      run: async () => exec(),
      all: async () => exec(),
      first: async () => exec().results[0] ?? null,
      exec,
    };
  };
  return {
    prepare: (sql: string) => stmt(sql),
    batch: async (list: ReturnType<typeof stmt>[]) => {
      d.exec('BEGIN');
      try {
        const out = list.map((s) => s.exec());
        d.exec('COMMIT');
        return out;
      } catch (err) {
        d.exec('ROLLBACK');
        throw err;
      }
    },
  };
}

const SECRET = 'test-secret-0123456789';
const FN_URL = 'https://fn.example/api/run';
const FN_BODY = 'event: whatever\ndata: {not parsed <&>}\n\nno frame at all';
const sample = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => RunEvent.parse(JSON.parse(l)));
const guide = (sample.find((e) => e.type === 'guide') as Extract<RunEvent, { type: 'guide' }>).guide; // slug "slack"

let db: DatabaseSync;
let env: Record<string, unknown>;
let calls: { url: string; init?: RequestInit }[];
let fnAnswer: (init?: RequestInit) => Promise<Response>;

beforeEach(() => {
  db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  env = {
    guides_db: d1(db),
    TURNSTILE_SITE_KEY: 'site',
    DAILY_SPEND_CAP_USD: '10',
    TURNSTILE_SECRET: 'turnstile-secret',
    IP_SALT: 'salt',
    RUN_FN_URL: FN_URL,
    RUN_SECRET: SECRET,
  };
  calls = [];
  fnAnswer = async () => new Response(FN_BODY, { headers: { 'content-type': 'text/event-stream' } });
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.includes('siteverify')) return Response.json({ success: true, action: 'generate' });
    if (url === FN_URL) return fnAnswer(init);
    throw new Error(`unexpected fetch ${url}`);
  });
});
afterEach(() => vi.unstubAllGlobals());

const call = (path: string, init: RequestInit) => worker.fetch(new Request(`https://app.example${path}`, init) as never, env as never);
const generate = (query = 'Slack') => call('/api/generate', { method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify({ query, turnstile: 'token' }) });
const runs = () => db.prepare('SELECT id, slug, status, cost_usd FROM runs').all() as { id: string; slug: string; status: string; cost_usd: number }[];
const guideRow = (slug: string) => db.prepare('SELECT json, badge, status FROM guides WHERE slug = ?').get(slug) as { json: string | null; badge: string; status: string } | undefined;

describe('POST /api/generate proxies the run to the agent function', () => {
  it('sends the secret and the run, and pipes the function body back untouched', async () => {
    const res = await generate();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/event-stream');
    expect(await res.text()).toBe(FN_BODY);
    const fn = calls.find((c) => c.url === FN_URL)!;
    expect(fn.init?.method).toBe('POST');
    expect(fn.init?.redirect).toBe('manual'); // a redirect must not carry the secret to another host
    expect(new Headers(fn.init?.headers).get(SECRET_HEADER)).toBe(SECRET);
    const [run] = runs();
    expect(JSON.parse(String(fn.init?.body))).toEqual({ run_id: run.id, query: 'slack' }); // the toolkit slug normalises back to itself
    expect(run).toMatchObject({ slug: 'slack', status: 'running', cost_usd: 0.6 });
  });

  it('refuses a query that normalises to one character with 400, before the bot check or any spend', async () => {
    const res = await generate('G:/basecamp'); // became the slug "g" and two paid runs (docs/redteam.md, item 9)
    expect(res.status).toBe(400);
    expect(calls).toEqual([]); // no siteverify, no agent function
    expect(runs()).toEqual([]);
  });

  it('sends a name taken from a host with a capital letter', async () => {
    await generate('https://www.etsy.com');
    expect(JSON.parse(String(calls.find((c) => c.url === FN_URL)!.init?.body))).toMatchObject({ query: 'Etsy' });
  });

  it('answers 503 not_configured without the function URL or the secret, and reserves nothing', async () => {
    for (const missing of ['RUN_FN_URL', 'RUN_SECRET']) {
      env[missing] = undefined;
      const off = await generate();
      expect(off.status).toBe(503);
      expect(await off.json()).toMatchObject({ error: 'not_configured' });
      expect(runs()).toEqual([]);
      expect(calls.filter((c) => c.url === FN_URL)).toEqual([]);
      env[missing] = missing === 'RUN_FN_URL' ? FN_URL : SECRET;
    }
  });

  it('releases the reserve and says so plainly when the function answers with an error or a redirect', async () => {
    for (const answer of [async () => new Response('nope', { status: 500 }), async () => new Response(null, { status: 302, headers: { location: 'https://elsewhere.example/' } })]) {
      fnAnswer = answer;
      const res = await generate('Notion');
      expect(res.status).toBe(503);
      expect(await res.json()).toMatchObject({ error: 'unavailable', message: expect.stringMatching(/try again/i) });
      expect(runs().filter((r) => r.status === 'running')).toEqual([]);
      expect(runs().at(-1)).toMatchObject({ slug: 'notion', status: 'failed', cost_usd: 0 });
      expect(guideRow('notion')?.status).toBe('failed');
    }
  });

  it('leaves the run to the lost-run rule when the function cannot be reached, since it may have started', async () => {
    fnAnswer = async () => Promise.reject(new Error('offline'));
    const res = await generate('Notion');
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'unavailable' });
    expect(runs()).toEqual([expect.objectContaining({ slug: 'notion', status: 'running', cost_usd: 0.6 })]);
  });

  it('gives up after 15 s without response headers', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      let called!: () => void;
      const reached = new Promise<void>((r) => (called = r));
      let aborted = false;
      // Never answers on its own; rejects when the Worker aborts, as fetch does.
      fnAnswer = (init) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () => ((aborted = true), reject(new Error('aborted'))));
          called();
        });
      const pending = generate('Notion');
      await reached;
      await vi.advanceTimersByTimeAsync(14_999);
      expect(aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(aborted).toBe(true);
      expect((await pending).status).toBe(503);
      expect(runs()[0]).toMatchObject({ status: 'running', cost_usd: 0.6 });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('POST /api/generate refuses a near miss of a known name unless the user kept it', () => {
  // The owner's "notionn" of 7 December started a run and saved a guide: the browser's question is not enough, so the Worker asks too.
  const ask = (query: string, extra: Record<string, unknown> = {}) =>
    call('/api/generate', { method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify({ query, turnstile: 'token', ...extra }) });

  it('refuses "notionn" with 400 did_you_mean, before the bot check, writing nothing and spending nothing', async () => {
    for (const extra of [{}, { keep: false }, { keep: 'true' }, { keep: 1 }]) {
      const res = await ask(' notionn ', extra);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'did_you_mean', message: 'Did you mean Notion? Reload the page to choose.', name: 'Notion', typed: 'notionn' });
    }
    expect(calls).toEqual([]); // no siteverify, no agent function
    expect(runs()).toEqual([]);
    expect(guideRow('notionn')).toBeUndefined();
  });

  it('runs "notionn" as today when the request says the user kept it', async () => {
    const res = await ask('notionn', { keep: true });
    expect(res.status).toBe(200);
    expect(calls.map((c) => c.url)).toEqual([expect.stringContaining('siteverify'), FN_URL]);
    expect(runs()).toEqual([expect.objectContaining({ slug: 'notionn', status: 'running' })]);
  });

  it('runs an exact name, a far-off name, a URL and "Patreoen" as today, with or without keep', async () => {
    // Patreon is in no list, so "Patreoen" has nothing to be a near miss of.
    for (const [query, slug] of [['Notion', 'notion'], ['Patreon', 'patreon'], ['https://notionn.so', 'notionn'], ['Patreoen', 'patreoen']]) {
      const res = await ask(query);
      expect(res.status, query).toBe(200);
      expect(runs().at(-1), query).toMatchObject({ slug, status: 'running' });
    }
    expect(calls.filter((c) => c.url === FN_URL)).toHaveLength(4);
  });
});

describe('POST /api/_internal/settle settles a run once', () => {
  const RUN = '0b9a4c1e-3f7d-4c2a-9b8e-1d2c3b4a5f60';
  const OTHER = '1b9a4c1e-3f7d-4c2a-9b8e-1d2c3b4a5f60';
  const start = (slug = 'slack', id = RUN) => {
    db.prepare("INSERT INTO runs (id, slug, day, ip_hash, cost_usd, status, started_at) VALUES (?, ?, '2026-12-07', 'ip', 0.6, 'running', '2026-12-07T10:00:00Z')").run(id, slug);
    db.prepare("INSERT INTO guides (slug, json, badge, status, updated_at) VALUES (?, NULL, 'agent_generated', 'running', '2026-12-07') ON CONFLICT DO NOTHING").run(slug);
  };
  const settle = (o: { secret?: string; id?: string; slug?: string; status?: string; cost?: string; body?: string; method?: string } = {}) =>
    call(SETTLE_PATH, {
      method: o.method ?? 'POST',
      headers: { [SECRET_HEADER]: o.secret ?? SECRET, 'x-run-id': o.id ?? RUN, 'x-run-slug': o.slug ?? 'slack', 'x-run-status': o.status ?? 'done', 'x-run-cost': o.cost ?? '0.31' },
      body: o.method === 'GET' ? undefined : (o.body ?? JSON.stringify(guide)),
    });

  it('answers 404 to a wrong or missing secret, to GET, and when no secret is set', async () => {
    start();
    expect((await settle({ secret: 'wrong' })).status).toBe(404);
    expect((await settle({ secret: '' })).status).toBe(404);
    expect((await settle({ method: 'GET' })).status).toBe(404);
    env.RUN_SECRET = undefined;
    expect((await settle()).status).toBe(404);
    expect(runs()[0].status).toBe('running');
  });

  it('saves the guide and the real cost, then ignores a second post for the same run', async () => {
    start();
    expect((await settle()).status).toBe(200);
    expect(runs()[0]).toMatchObject({ status: 'done', cost_usd: 0.31 });
    expect(guideRow('slack')).toMatchObject({ status: 'ready', badge: 'agent_generated', json: JSON.stringify(guide) });

    const forged = JSON.stringify({ ...guide, meta: { ...guide.meta, app: 'Forged' } });
    expect((await settle({ body: forged, cost: '9' })).status).toBe(409);
    expect((await settle({ status: 'failed', body: '', cost: '9' })).status).toBe(409);
    expect(runs()[0]).toMatchObject({ status: 'done', cost_usd: 0.31 });
    expect(guideRow('slack')).toMatchObject({ status: 'ready', json: JSON.stringify(guide) });
  });

  it('lists the settled guide in the index, in the same shape, cached by the browser for 60 s', async () => {
    start();
    await settle();
    const res = await call('/api/guides', { method: 'GET' });
    expect(res.headers.get('cache-control')).toBe('max-age=60');
    expect(await res.json()).toEqual([
      {
        slug: 'slack',
        app: guide.meta.app,
        badge: 'agent_generated',
        difficulty: guide.body.tracks[0].difficulty,
        composio_status: guide.meta.composio_status,
        verified: verifiedShare(guide),
        unreadable: claimsOf(guide).filter(({ claim }) => claim.verify === 'unreachable' && claim.sources.some((s) => /^https?:/.test(s.url))).length,
        checked_on: guide.meta.checked_on,
      },
    ]);
  });

  it('refuses an unknown run, a run of another slug, and a guide for another app', async () => {
    start();
    start('notion', OTHER);
    expect((await settle({ id: 'nope' })).status).toBe(409);
    expect((await settle({ slug: 'notion' })).status).toBe(409); // the run is for slack
    expect((await settle({ id: OTHER, slug: 'notion' })).status).toBe(409); // a slack guide for the notion run
    expect((await settle({ body: 'not json' })).status).toBe(409);
    expect(runs().map((r) => r.status)).toEqual(['running', 'running']);
    expect([guideRow('slack')?.json, guideRow('notion')?.json]).toEqual([null, null]);
  });

  it('never overwrites a hand-checked guide', async () => {
    start();
    db.prepare("UPDATE guides SET json = '{\"hand\":1}', badge = 'hand_checked', status = 'ready' WHERE slug = 'slack'").run();
    expect((await settle({ body: JSON.stringify({ ...guide, meta: { ...guide.meta, badge: 'hand_checked' } }) })).status).toBe(409);
    await settle();
    expect(guideRow('slack')).toMatchObject({ json: '{"hand":1}', badge: 'hand_checked' });
  });

  it('settles a failed run with what it spent and marks its guide failed', async () => {
    start();
    expect((await settle({ status: 'failed', cost: '0.12', body: '' })).status).toBe(200);
    expect(runs()[0]).toMatchObject({ status: 'failed', cost_usd: 0.12 });
    expect(guideRow('slack')?.status).toBe('failed');
  });

  it('refuses bad headers and a body over the cap without touching the run', async () => {
    start();
    for (const o of [{ status: 'ready' }, { cost: '-1' }, { cost: 'abc' }, { cost: '' }, { status: 'done', body: '' }]) expect((await settle(o)).status).toBe(400);
    expect((await settle({ body: 'x'.repeat(600 * 1024) })).status).toBe(413);
    expect(runs()[0]).toMatchObject({ status: 'running', cost_usd: 0.6 });
  });
});

describe('POST /api/generate with a JSON body that is not an object', () => {
  it.each([['null'], ['[]'], ['5'], ['"Slack"']])('answers 400 bad_query to %s, before the bot check and any reserve', async (body) => {
    const res = await call('/api/generate', { method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'bad_query' });
    expect(calls).toEqual([]);
    expect(runs()).toEqual([]);
  });
});

describe('GET /api/guides/<slug> matches the slug in any case', () => {
  it('opens the slack guide at /api/guides/Slack and /api/guides/SLACK, and only the slug ignores case', async () => {
    db.prepare("INSERT INTO guides (slug, json, badge, status, updated_at) VALUES ('slack', ?, 'agent_generated', 'ready', '2026-12-08')").run(JSON.stringify(guide));
    for (const slug of ['slack', 'Slack', 'SLACK']) {
      const res = await call('/api/guides/' + slug, { method: 'GET' });
      expect(res.status, slug).toBe(200);
      expect(await res.json()).toEqual(guide);
    }
    expect((await call('/API/GUIDES/slack', { method: 'GET' })).status).toBe(404);
  });
});

describe('without TURNSTILE_SECRET (generation not yet proven)', () => {
  beforeEach(() => {
    env.TURNSTILE_SECRET = undefined;
  });

  it('keeps the public routes off: generate answers not_configured and status says paused', async () => {
    const res = await generate();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'not_configured' });
    expect(await (await call('/api/status', { method: 'GET' })).json()).toMatchObject({ generation: 'paused', reason: expect.stringMatching(/not switched on/) });
    expect(runs()).toEqual([]);
    expect(calls.filter((c) => c.url === FN_URL)).toEqual([]);
  });

  it('answers 404 on the removed measure route', async () => {
    expect((await call('/api/_measure', { method: 'POST', body: JSON.stringify({ app: 'Slack' }) })).status).toBe(404);
  });
});

describe('the per-IP limit from IP_RUNS_PER_DAY', () => {
  it('at 1: the first run starts, the second is refused with the per-IP message and starts nothing', async () => {
    env.IP_RUNS_PER_DAY = '1';
    expect((await generate('Slack')).status).toBe(200);
    const second = await generate('Notion');
    expect(second.status).toBe(429);
    expect(await second.json()).toMatchObject({ error: 'ip_limited', message: "You have used today's new guides. Try again tomorrow, or browse the library." }); // no number: the limit is a var
    expect(runs().map((r) => r.slug)).toEqual(['slack']);
    expect(calls.filter((c) => c.url === FN_URL)).toHaveLength(1);
  });
});

describe("GET /api/status: the caller's runs left today", () => {
  const ip = '1.2.3.4';
  const hash = createHash('sha256').update(ip + 'salt').digest('hex'); // what /api/generate stores for this IP
  const day = new Date().toISOString().slice(0, 10);
  const addRuns = (n: number, ipHash = hash) => {
    for (let i = 0; i < n; i++) db.prepare("INSERT INTO runs (id, slug, day, ip_hash, cost_usd, status, started_at) VALUES (?, ?, ?, ?, 0.3, 'done', ?)").run(`r-${ipHash.slice(0, 4)}-${i}`, `app${i}`, day, ipHash, new Date().toISOString());
  };
  const status = async () => {
    const res = await call('/api/status', { method: 'GET', headers: { 'CF-Connecting-IP': ip } });
    return { res, text: await res.text() };
  };

  for (const [used, left] of [[0, 20], [3, 17], [19, 1], [20, 0], [25, 0]] as const)
    it(`with ${used} runs today: limit 20, ${left} left, and nothing about the IP in the body`, async () => {
      addRuns(used);
      addRuns(4, 'another-ip');
      const { res, text } = await status();
      expect(res.headers.get('cache-control')).toBe('no-store'); // per visitor: never cached
      expect(JSON.parse(text)).toMatchObject({ generation: 'open', runs_per_day: 20, runs_left: left });
      expect(text).not.toContain(ip);
      expect(text).not.toContain(hash);
    });

  it('counts the runs /api/generate made for the same IP, as it counts them', async () => {
    expect((await generate('Slack')).status).toBe(200);
    expect(JSON.parse((await status()).text)).toMatchObject({ runs_per_day: 20, runs_left: 19 });
  });

  it('shows a lowered limit from IP_RUNS_PER_DAY', async () => {
    env.IP_RUNS_PER_DAY = '1';
    expect(JSON.parse((await status()).text)).toMatchObject({ runs_per_day: 1, runs_left: 1 });
    addRuns(1);
    expect(JSON.parse((await status()).text)).toMatchObject({ runs_per_day: 1, runs_left: 0 });
  });

  it('leaves runs_left out, and still answers, when the count fails', async () => {
    const real = env.guides_db as ReturnType<typeof d1>;
    env.guides_db = { ...real, prepare: (sql: string) => (sql.includes('ip_hash') ? { bind: () => ({ first: async () => Promise.reject(new Error('D1 down')) }) } : real.prepare(sql)) };
    const { res, text } = await status();
    expect(res.status).toBe(200);
    const body = JSON.parse(text);
    expect(body).toMatchObject({ ok: true, generation: 'open', runs_per_day: 20 });
    expect(body).not.toHaveProperty('runs_left');
  });

  it('gives no numbers while generation is not switched on', async () => {
    env.TURNSTILE_SECRET = undefined;
    const body = JSON.parse((await status()).text);
    expect(body).toMatchObject({ generation: 'paused' });
    expect(body).not.toHaveProperty('runs_per_day');
    expect(body).not.toHaveProperty('runs_left');
  });
});
