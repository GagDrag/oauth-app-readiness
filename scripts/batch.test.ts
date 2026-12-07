import { describe, expect, it } from 'vitest';
import agentGuide from '../eval/results/2026-12-06-3-guides/github.json';
import { Guide } from '../shared/guide';
import { runBatch, type Entry, type Options, type Results, type RunOne, type Store } from './batch';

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
const byApp = (app: string) => list.find((e) => e.app === app)!;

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
function fakeAgent(behave: Behaviour = (e) => guideFor(e)) {
  const calls: string[] = [];
  const attempts = new Map<string, number>();
  let inFlight = 0;
  let maxInFlight = 0;
  const runOne: RunOne = async (app, sink) => {
    const e = byApp(app);
    calls.push(e.slug);
    const n = (attempts.get(e.slug) ?? 0) + 1;
    attempts.set(e.slug, n);
    maxInFlight = Math.max(maxInFlight, ++inFlight);
    await new Promise((r) => setTimeout(r, 5));
    inFlight--;
    const out = behave(e, n);
    if ('fail' in out) throw Object.assign(new Error(out.fail), out.cost === undefined ? {} : { cost_usd: out.cost });
    await sink({ type: 'done', slug: e.slug, cost_usd: out.meta.run.cost_usd, seconds: 1, verified: { n: 1, m: 2 } });
    return out;
  };
  return { runOne, calls, maxInFlight: () => maxInFlight };
}
const opts = (o: Partial<Options> & Pick<Options, 'runOne' | 'store'>): Options => ({ maxUsd: 40, concurrency: 1, redo: false, now: Date.now, log: () => {}, ...o });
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
    const r = await runBatch(list, opts({ runOne: agent.runOne, store: memoryStore(undefined, ['discord']) }));
    expect(agent.calls).not.toContain('discord');
    expect(rowOf(r, 'discord')).toMatchObject({ outcome: 'skipped', attempts: 0, cost_usd: 0 });
    const again = fakeAgent();
    await runBatch(list, opts({ runOne: again.runOne, store: memoryStore(undefined, ['discord']), redo: true }));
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
    const agent = fakeAgent();
    const many = Array.from({ length: 12 }, (_, i) => ({ rank: i + 1, slug: 'app' + i, app: 'App' + i }));
    list.push(...many); // byApp looks entries up in list
    try {
      const r = await runBatch(many, opts({ runOne: agent.runOne, store: memoryStore(), concurrency: 3, maxUsd: 2 }));
      expect(agent.maxInFlight()).toBe(3);
      expect(r.spent_usd).toBeLessThanOrEqual(2);
      expect(r.apps.filter((a) => a.outcome === 'written').length).toBeGreaterThan(3);
      expect(r.apps).toHaveLength(12);
    } finally {
      list.splice(4);
    }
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
    const r = await runBatch(list.slice(1, 2), opts({ runOne: second.runOne, store, maxUsd: 5 }));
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
});
