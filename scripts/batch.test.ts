import { describe, expect, it } from 'vitest';
import agentGuide from '../eval/results/2026-12-06-3-guides/github.json';
import { Guide } from '../shared/guide';
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claimsOf } from '../shared/guide';
import { fileStore, MAX_GUIDE_BYTES, runBatch, type Entry, type Options, type Results, type RunOne, type Store } from './batch';

// A real agent guide from eval run 3, renamed to each fake app.
const guideFor = (e: Entry, cost = 0.2): Guide => {
  const g = structuredClone(Guide.parse(agentGuide));
  Object.assign(g.meta, { slug: e.slug, app: e.app, toolkit: e.slug });
  g.meta.run.cost_usd = cost;
  return g;
};
const list: Entry[] = [
  { rank: 3, slug: 'trello', app: 'Trello' },
  { rank: 1, slug: 'asana', app: 'Asana' },
  { rank: 2, slug: 'discord', app: 'Discord' },
  { rank: 4, slug: 'airtable', app: 'Airtable' },
];

function memoryStore(results?: Results, files: string[] = []) {
  const guides = new Map<string, Guide>(files.map((s) => [s, guideFor({ rank: 0, slug: s, app: s })]));
  const store: Store & { results?: Results; guides: Map<string, Guide>; saves: number } = {
    results,
    guides,
    saves: 0,
    load: () => structuredClone(store.results),
    save: (r) => {
      store.results = structuredClone(r);
      store.saves++;
    },
    hasGuide: (slug) => guides.has(slug),
    writeGuide: (slug, g) => void guides.set(slug, g),
  };
  return store;
}
type Behaviour = (e: Entry, attempt: number) => Guide | { fail: string; cost?: number };
const many = (n: number) => Array.from({ length: n }, (_, i) => ({ rank: i + 1, slug: 'app' + i, app: 'App' + i }));
function fakeAgent(behave: Behaviour = (e) => guideFor(e), entries: Entry[] = list, hang = false) {
  const calls: string[] = [];
  const attempts = new Map<string, number>();
  let inFlight = 0;
  let maxInFlight = 0;
  const runOne: RunOne = async (app, sink) => {
    const e = entries.find((x) => x.app === app)!;
    calls.push(e.slug);
    const n = (attempts.get(e.slug) ?? 0) + 1;
    attempts.set(e.slug, n);
    maxInFlight = Math.max(maxInFlight, ++inFlight);
    await new Promise((r) => (hang ? undefined : setTimeout(r, 5))); // hang: the run never ends, as when the script is killed
    inFlight--;
    const out = behave(e, n);
    if ('fail' in out) throw Object.assign(new Error(out.fail), out.cost === undefined ? {} : { cost_usd: out.cost });
    await sink({ type: 'done', slug: e.slug, cost_usd: out.meta.run.cost_usd, seconds: 1, verified: { n: 1, m: 2 } });
    return out;
  };
  return { runOne, calls, maxInFlight: () => maxInFlight };
}
const opts = (o: Partial<Options> & Pick<Options, 'runOne' | 'store'>): Options => ({ maxUsd: 40, concurrency: 1, redo: false, now: Date.now, log: () => {}, ...o });
const emptyResults = (): Results => ({ max_usd: 40, spent_usd: 0, updated_at: '', stopped: '', apps: [] });
const rowOf = (r: Results, slug: string) => r.apps.find((a) => a.slug === slug)!;

describe('runBatch', () => {
  it('runs the list in rank order and writes a guide and a results row for each app', async () => {
    const agent = fakeAgent();
    const store = memoryStore();
    const r = await runBatch(list, opts({ runOne: agent.runOne, store }));
    expect(agent.calls).toEqual(['asana', 'discord', 'trello', 'airtable']);
    expect([...store.guides.keys()].sort()).toEqual(['airtable', 'asana', 'discord', 'trello']);
    expect(r.apps.map((a) => a.slug)).toEqual(['asana', 'discord', 'trello', 'airtable']);
    expect(rowOf(r, 'asana')).toMatchObject({ rank: 1, outcome: 'written', attempts: 1, cost_usd: 0.2, error: '' });
    expect(rowOf(r, 'asana').claims).toBeGreaterThan(0);
    expect(rowOf(r, 'asana').confirmed).toBeLessThanOrEqual(rowOf(r, 'asana').claims);
    expect(r.spent_usd).toBeCloseTo(0.8);
  });

  it('skips an app whose guide file exists, unless --redo', async () => {
    const agent = fakeAgent();
    const r = await runBatch(list, opts({ runOne: agent.runOne, store: memoryStore(emptyResults(), ['discord']) }));
    expect(agent.calls).not.toContain('discord');
    expect(rowOf(r, 'discord')).toMatchObject({ outcome: 'skipped', attempts: 0, cost_usd: 0 });
    const again = fakeAgent();
    await runBatch(list, opts({ runOne: again.runOne, store: memoryStore(emptyResults(), ['discord']), redo: true }));
    expect(again.calls).toContain('discord');
  });

  it('retries a failed run once and no more, counting both runs in the cost', async () => {
    const agent = fakeAgent((e, n) => (e.slug === 'asana' ? { fail: 'research came back with no citation', cost: 0.1 } : e.slug === 'discord' && n === 1 ? { fail: 'flaky', cost: 0.15 } : guideFor(e)));
    const r = await runBatch(list, opts({ runOne: agent.runOne, store: memoryStore() }));
    expect(agent.calls.filter((s) => s === 'asana')).toHaveLength(2);
    expect(rowOf(r, 'asana')).toMatchObject({ outcome: 'failed', attempts: 2, cost_usd: 0.2, error: 'research came back with no citation' });
    expect(rowOf(r, 'discord')).toMatchObject({ outcome: 'written', attempts: 2, cost_usd: 0.35 });
    expect(r.spent_usd).toBeCloseTo(0.2 + 0.35 + 0.4);
  });

  it('counts a failed run with no reported cost as a full reserve', async () => {
    const agent = fakeAgent((e) => (e.slug === 'asana' ? { fail: 'crash' } : guideFor(e)));
    const r = await runBatch(list.slice(1, 2), opts({ runOne: agent.runOne, store: memoryStore() }));
    expect(r.spent_usd).toBeCloseTo(1.2);
  });

  it('writes a guide only if it passes the live checks, and retries one that does not', async () => {
    const bad = (e: Entry) => ({ ...guideFor(e), meta: { ...guideFor(e).meta, badge: 'hand_checked' as const } });
    const wrongSlug = (e: Entry) => guideFor({ ...e, slug: 'other' });
    const agent = fakeAgent((e, n) => (e.slug === 'asana' ? bad(e) : e.slug === 'discord' && n === 1 ? wrongSlug(e) : guideFor(e)));
    const store = memoryStore();
    const r = await runBatch(list, opts({ runOne: agent.runOne, store }));
    expect(store.guides.has('asana')).toBe(false);
    expect(rowOf(r, 'asana')).toMatchObject({ outcome: 'failed', attempts: 2 });
    expect(rowOf(r, 'asana').error).toContain('not agent_generated');
    expect(rowOf(r, 'discord')).toMatchObject({ outcome: 'written', attempts: 2 });
    expect(store.guides.get('discord')!.meta.slug).toBe('discord');
  });

  it('refuses the hand-checked slugs without running them', async () => {
    const agent = fakeAgent();
    const withGithub = [...list, { rank: 5, slug: 'github', app: 'GitHub' }];
    const r = await runBatch(withGithub, opts({ runOne: agent.runOne, store: memoryStore() }));
    expect(agent.calls).not.toContain('github');
    expect(rowOf(r, 'github')).toMatchObject({ outcome: 'refused', attempts: 0 });
  });

  it('stops before the next run could cross --max-usd, failed runs included, and records the rest as not run', async () => {
    // Reserve per run: max(dearest so far, 0.60). Asana fails twice (0.25 each), Discord costs 0.20: 0.70 spent, and 0.70 + 0.60 > 1.20 stops.
    const agent = fakeAgent((e) => (e.slug === 'asana' ? { fail: 'x', cost: 0.25 } : guideFor(e, 0.2)));
    const r = await runBatch(list, opts({ runOne: agent.runOne, store: memoryStore(), maxUsd: 1.2 }));
    expect(agent.calls).toEqual(['asana', 'asana', 'discord']);
    expect(r.spent_usd).toBeCloseTo(0.7);
    expect(r.spent_usd).toBeLessThanOrEqual(1.2);
    expect(rowOf(r, 'trello')).toMatchObject({ outcome: 'not_run', error: 'stopped by the cap' });
    expect(rowOf(r, 'airtable').outcome).toBe('not_run');
    expect(r.stopped).toContain('Stopped before trello');
  });

  it('never has more runs in flight than --concurrency, and the cap holds with runs in flight', async () => {
    const apps = many(12);
    const agent = fakeAgent(undefined, apps);
    const r = await runBatch(apps, opts({ runOne: agent.runOne, store: memoryStore(), concurrency: 3, maxUsd: 2 }));
    expect(agent.maxInFlight()).toBe(3);
    expect(r.spent_usd).toBeLessThanOrEqual(2);
    expect(r.apps.filter((a) => a.outcome === 'written').length).toBeGreaterThan(3);
    expect(r.apps).toHaveLength(12);
  });

  it('can be stopped and started again without redoing an app or counting its cost twice', async () => {
    const store = memoryStore();
    const first = fakeAgent((e) => (e.slug === 'discord' ? { fail: 'x', cost: 0.1 } : guideFor(e)));
    await runBatch(list.slice(1, 3), opts({ runOne: first.runOne, store })); // asana written, discord failed twice
    const spentBefore = store.results!.spent_usd;
    const second = fakeAgent();
    const r = await runBatch(list, opts({ runOne: second.runOne, store }));
    expect(second.calls).toEqual(['trello', 'airtable']); // asana has its file; discord used its retry
    expect(rowOf(r, 'asana')).toMatchObject({ outcome: 'written', attempts: 1 });
    expect(rowOf(r, 'discord')).toMatchObject({ outcome: 'failed', attempts: 2 });
    expect(r.spent_usd).toBeCloseTo(spentBefore + 0.4);
  });

  it('gives an app stopped by the cap after one failed run its retry on the next start', async () => {
    const store = memoryStore();
    const first = fakeAgent((e) => (e.slug === 'asana' ? { fail: 'x', cost: 0.5 } : guideFor(e)));
    await runBatch(list.slice(1, 2), opts({ runOne: first.runOne, store, maxUsd: 1 }));
    expect(rowOf(store.results!, 'asana')).toMatchObject({ outcome: 'failed', attempts: 1, cost_usd: 0.5 });
    const second = fakeAgent();
    const r = await runBatch(list.slice(1, 2), opts({ runOne: second.runOne, store, maxUsd: 5, newCap: true }));
    expect(second.calls).toEqual(['asana']);
    expect(rowOf(r, 'asana')).toMatchObject({ outcome: 'written', attempts: 2, cost_usd: 0.7 });
    expect(r.spent_usd).toBeCloseTo(0.7);
  });

  it('saves the results after every attempt', async () => {
    const store = memoryStore();
    const agent = fakeAgent((e, n) => (n === 1 ? { fail: 'x', cost: 0.1 } : guideFor(e)));
    await runBatch(list.slice(1, 2), opts({ runOne: agent.runOne, store }));
    expect(store.saves).toBeGreaterThanOrEqual(3); // start, after the failed attempt, after the written guide
  });

  it('counts the reserves of runs in flight, so only two runs at the full reserve start under a 1.50 cap', async () => {
    const agent = fakeAgent((e) => guideFor(e, 0.6));
    const r = await runBatch(list.slice(1, 4), opts({ runOne: agent.runOne, store: memoryStore(), concurrency: 3, maxUsd: 1.5 }));
    expect(agent.calls).toHaveLength(2);
    expect(r.spent_usd).toBeCloseTo(1.2);
  });

  it('reserves the dearest run so far once it is above 0.60', async () => {
    // 1.00 spent, reserve 1.00: 2.00 fits under 2.70; then 2.00 + 1.00 does not (a 0.60 reserve would let a third run start).
    const agent = fakeAgent((e) => guideFor(e, 1));
    await runBatch(list, opts({ runOne: agent.runOne, store: memoryStore(), maxUsd: 2.7 }));
    expect(agent.calls).toEqual(['asana', 'discord']);
  });

  it('keeps the spend of runs in flight across a kill: cap 2, three runs killed, the restart stays under the cap', async () => {
    const store = memoryStore();
    const killed = fakeAgent(undefined, list, true);
    void runBatch(list, opts({ runOne: killed.runOne, store, concurrency: 3, maxUsd: 2 }));
    while (killed.calls.length < 3) await new Promise((r) => setTimeout(r, 1));
    await new Promise((r) => setTimeout(r, 5));
    const onDisk = structuredClone(store.results!); // what a kill leaves
    expect(onDisk.spent_usd).toBeCloseTo(1.8); // three reserves of 0.60
    const restart = fakeAgent((e) => guideFor(e, 0.6));
    const r = await runBatch(list, opts({ runOne: restart.runOne, store: memoryStore(onDisk), concurrency: 3, maxUsd: 2 }));
    expect(restart.calls).toEqual([]); // 1.80 + 0.60 > 2
    expect(r.spent_usd).toBeLessThanOrEqual(2);
  });

  it('refuses to start when guide files exist and results.json is missing', async () => {
    await expect(runBatch(list, opts({ runOne: fakeAgent().runOne, store: memoryStore(undefined, ['asana']) }))).rejects.toThrow('results.json is missing');
  });

  it('refuses a restart with a different --max-usd unless --new-cap', async () => {
    const store = memoryStore();
    await runBatch(list.slice(1, 2), opts({ runOne: fakeAgent().runOne, store, maxUsd: 10 }));
    await expect(runBatch(list, opts({ runOne: fakeAgent().runOne, store, maxUsd: 20 }))).rejects.toThrow('--new-cap');
    const r = await runBatch(list, opts({ runOne: fakeAgent().runOne, store, maxUsd: 20, newCap: true }));
    expect(r.max_usd).toBe(20);
  });

  it('takes the larger of the saved spend and the sum of the rows', async () => {
    const store = memoryStore();
    await runBatch(list.slice(1, 2), opts({ runOne: fakeAgent().runOne, store }));
    store.results!.spent_usd = 0; // edited by hand
    const r = await runBatch(list.slice(2, 3), opts({ runOne: fakeAgent().runOne, store }));
    expect(r.spent_usd).toBeCloseTo(0.4);
  });

  it('does not write a guide in which no claim has a web source, and retries it', async () => {
    const sourceless = (e: Entry) => {
      const g = guideFor(e);
      for (const { claim } of claimsOf(g)) Object.assign(claim, { level: 'unverified', sources: [], verify: 'no_source' });
      return g;
    };
    const store = memoryStore();
    const r = await runBatch(list.slice(1, 2), opts({ runOne: fakeAgent(sourceless).runOne, store }));
    expect(rowOf(r, 'asana')).toMatchObject({ outcome: 'failed', attempts: 2, error: 'no claim has a web source' });
    expect(store.guides.has('asana')).toBe(false);
  });

  it('does not write a guide too large for the loader', async () => {
    const huge = (e: Entry) => {
      const g = guideFor(e);
      g.body.gotchas = Array.from({ length: 200 }, (_, i) => ({ ...g.body.gotchas[0], text: g.body.gotchas[0].text + ' ' + i }));
      return g;
    };
    expect(JSON.stringify(huge(list[1])).length).toBeGreaterThan(MAX_GUIDE_BYTES);
    const r = await runBatch(list.slice(1, 2), opts({ runOne: fakeAgent(huge).runOne, store: memoryStore() }));
    expect(rowOf(r, 'asana')).toMatchObject({ outcome: 'failed', attempts: 2 });
    expect(rowOf(r, 'asana').error).toContain("over the loader's limit");
  });

  it('stops by itself after more than 3 failed runs among the first 10 apps', async () => {
    const apps = many(12);
    const agent = fakeAgent(() => ({ fail: 'no citation', cost: 0.1 }), apps);
    const r = await runBatch(apps, opts({ runOne: agent.runOne, store: memoryStore() }));
    expect(agent.calls).toEqual(['app0', 'app0', 'app1', 'app1']);
    expect(r.stopped).toBe('Stopped early: 4 failed runs among the first 10 apps.');
    expect(rowOf(r, 'app2')).toMatchObject({ outcome: 'not_run', error: 'stopped early' });
    expect(r.spent_usd).toBeCloseTo(0.4);
  });

  it('does not give an app that failed twice in an earlier session a slot among the first 10 for the early stop', async () => {
    const apps = many(13);
    const failedBefore = apps.slice(0, 10).map((e) => ({ slug: e.slug, rank: e.rank, outcome: 'failed' as const, attempts: 2, cost_usd: 0.2, seconds: 1, claims: 0, confirmed: 0, total_claims: 0, error: 'old' }));
    const agent = fakeAgent(() => ({ fail: 'no citation', cost: 0.1 }), apps);
    const r = await runBatch(apps, opts({ runOne: agent.runOne, store: memoryStore({ ...emptyResults(), spent_usd: 2, apps: failedBefore }) }));
    expect(agent.calls).toEqual(['app10', 'app10', 'app11', 'app11']);
    expect(r.stopped).toBe('Stopped early: 4 failed runs among the first 10 apps.');
    expect(rowOf(r, 'app0')).toMatchObject({ attempts: 2, error: 'old' });
  });

  it('records the row before the guide file, so a kill in between leaves the app to rerun', async () => {
    const store = memoryStore();
    store.writeGuide = () => {
      throw new Error('killed');
    };
    await expect(runBatch(list.slice(1, 2), opts({ runOne: fakeAgent().runOne, store }))).rejects.toThrow('killed');
    expect(rowOf(store.results!, 'asana').outcome).toBe('written');
    const again = fakeAgent();
    await runBatch(list.slice(1, 2), opts({ runOne: again.runOne, store: memoryStore(store.results) }));
    expect(again.calls).toEqual(['asana']);
  });
});

describe('fileStore', () => {
  it('removes *.json.tmp files a kill left behind', () => {
    const dir = mkdtempSync(join(tmpdir(), 'batch-'));
    mkdirSync(join(dir, 'guides'));
    writeFileSync(join(dir, 'results.json.tmp'), '{');
    writeFileSync(join(dir, 'guides', 'asana.json.tmp'), '{');
    writeFileSync(join(dir, 'guides', 'discord.json'), '{}');
    fileStore(dir);
    expect(readdirSync(dir)).toEqual(['guides']);
    expect(readdirSync(join(dir, 'guides'))).toEqual(['discord.json']);
  });
});
