// The batch of agent drafts (ADR 0012, spec sections 9 and 12): runs the live agent and verifier over data/batch/list.json in rank order.
// npx tsx --env-file=<main checkout>/.dev.vars scripts/batch.ts --max-usd 40 [--concurrency 3] [--redo] [--new-cap] [--apps a,b] [--fake]
// Writes data/batch/guides/<slug>.json for each guide that passes the live path's checks, and data/batch/results.json after every attempt.
// Stop it at any time and start it again: apps with a guide file, or that failed twice already, are skipped (unless --redo), and the spend
// so far is read back from results.json, so the cap covers every session together (--new-cap to change it). More than 3 failed runs
// among the first 10 apps stop the batch.
import Anthropic from '@anthropic-ai/sdk';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import type { RunEvent } from '../shared/events';
import { claimsOf, verifiedShare, type Guide } from '../shared/guide';
import { HAND_CHECKED } from '../eval/compare';
import { checked } from '../eval/harness';
import { RESERVE_USD } from '../worker/limits';

export type Entry = { rank: number; slug: string; app: string };
export type Outcome = 'written' | 'failed' | 'not_run' | 'skipped' | 'refused';
/** One app. claims and confirmed are the verified share as the site shows it ("confirmed of claims"); total_claims counts every claim. */
export type Row = { slug: string; rank: number; outcome: Outcome; attempts: number; cost_usd: number; seconds: number; claims: number; confirmed: number; total_claims: number; error: string };
export type Results = { max_usd: number; spent_usd: number; updated_at: string; stopped: string; apps: Row[] };
export type RunOne = (query: string, sink: (event: RunEvent) => void | Promise<void>) => Promise<Guide>;
export type Store = {
  load(): Results | undefined;
  save(results: Results): void;
  hasGuide(slug: string): boolean;
  writeGuide(slug: string, guide: Guide): void;
};
export type Options = { maxUsd: number; concurrency: number; redo: boolean; newCap?: boolean; runOne: RunOne; store: Store; now: () => number; log: (message: string) => void };

// The owner's rule: more than 3 failed runs among the first 10 apps of a session stops the batch instead of spending on.
export const EARLY = { apps: 10, maxFailures: 3 };

// load-guides.ts refuses a guide whose INSERT is over D1's 100 KB statement limit, which would stop the whole load; leave room for the SQL around it.
export const MAX_GUIDE_BYTES = 95_000;
const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** The guide as the live path would save it (fn/handler.ts checks, the settle SQL's slug and badge, the loader's size limit), or a thrown reason. */
export function valid(guide: Guide, slug: string): Guide {
  const g = checked(guide, slug);
  if (verifiedShare(g).m === 0) throw new Error('no claim has a web source'); // it would show "0 of 0"
  const bytes = Buffer.byteLength(JSON.stringify(g).replaceAll("'", "''"));
  if (bytes > MAX_GUIDE_BYTES) throw new Error(`the guide is ${bytes} bytes, over the loader's limit`);
  return g;
}

export async function runBatch(list: Entry[], o: Options): Promise<Results> {
  const prior = o.store.load();
  if (!prior && list.some((e) => o.store.hasGuide(e.slug))) throw new Error('guide files exist but results.json is missing, so the spend so far is unknown. Restore results.json first.');
  if (prior && prior.max_usd !== o.maxUsd && !o.newCap) throw new Error(`results.json was written with --max-usd ${prior.max_usd}; pass --new-cap to change it to ${o.maxUsd}.`);
  const rows = new Map((prior?.apps ?? []).map((r) => [r.slug, r]));
  // Every attempt's cost from earlier sessions too, so a restart neither forgets nor double-counts. The saved figure also holds the
  // reserves of runs that were in flight when a session was killed.
  let spent = Math.max(prior?.spent_usd ?? 0, (prior?.apps ?? []).reduce((s, r) => s + r.cost_usd, 0));
  let reserved = 0; // held by runs in flight
  let inFlight = 0; // counted apart from reserved, which float rounding never brings back to exactly 0
  let dearest = 0;
  let stopped = '';
  let halted = false; // the early-stop rule fired
  let earlyFailures = 0;
  const save = () => {
    const order = new Map(list.map((e) => [e.slug, e.rank]));
    const apps = [...rows.values()].sort((a, b) => (order.get(a.slug) ?? a.rank) - (order.get(b.slug) ?? b.rank));
    // spent plus reserved: a kill mid-run leaves each run in flight counted as its reserve
    o.store.save({ max_usd: o.maxUsd, spent_usd: Number((spent + reserved).toFixed(4)), updated_at: new Date(o.now()).toISOString(), stopped, apps });
  };
  const row = (e: Entry, r: Partial<Row>) => rows.set(e.slug, { slug: e.slug, rank: e.rank, outcome: 'not_run', attempts: 0, cost_usd: 0, seconds: 0, claims: 0, confirmed: 0, total_claims: 0, error: '', ...r });

  // Budget: an attempt starts only if what is spent, what runs in flight may spend, and its own reserve all fit under the cap.
  let waiting: (() => void)[] = [];
  const take = async (): Promise<number | null> => {
    for (;;) {
      if (halted) return null;
      const next = Math.max(dearest, RESERVE_USD);
      if (spent + reserved + next <= o.maxUsd) {
        reserved += next;
        inFlight++;
        return next;
      }
      if (inFlight === 0) return null;
      await new Promise<void>((r) => waiting.push(r)); // a run in flight may finish cheaper than its reserve
    }
  };
  const release = (hold: number, cost: number) => {
    reserved -= hold;
    inFlight--;
    spent += cost;
    dearest = Math.max(dearest, cost);
    const wake = waiting;
    waiting = [];
    wake.forEach((r) => r());
  };

  // Each app to run, with the attempts and cost an earlier session already spent on it (one retry only, also across restarts).
  const todo: { e: Entry; used: number; cost: number }[] = [];
  for (const e of [...list].sort((a, b) => a.rank - b.rank)) {
    const before = o.redo ? undefined : rows.get(e.slug);
    if (HAND_CHECKED.includes(e.slug) || existsSync(`data/guides/${e.slug}.json`)) row(e, { outcome: 'refused', error: 'a hand-checked guide has this slug' });
    else if (!o.redo && o.store.hasGuide(e.slug)) {
      if (before?.outcome !== 'written') row(e, { outcome: 'skipped', error: 'guide file exists' });
    } else if (before?.outcome === 'failed' && before.attempts >= 2) continue; // keeps its row, and no slot among the first 10
    else todo.push({ e, used: before?.outcome === 'failed' ? before.attempts : 0, cost: before?.outcome === 'failed' ? before.cost_usd : 0 });
  }
  save();
  const early = new Set(todo.slice(0, EARLY.apps).map((t) => t.e.slug));

  const runApp = async ({ e, used, cost }: (typeof todo)[number]) => {
    let error = rows.get(e.slug)?.error ?? '';
    for (let attempt = used + 1; attempt <= 2; attempt++) {
      const hold = await take();
      if (hold !== null) save(); // the reserve is on disk before the run can spend it
      if (hold === null) {
        stopped ||= halted ? '' : `Stopped before ${e.slug}: ${spent.toFixed(2)} USD spent, the next run may cost ${Math.max(dearest, RESERVE_USD).toFixed(2)}, the cap is ${o.maxUsd}.`;
        row(e, attempt === 1 ? { error: halted ? 'stopped early' : 'stopped by the cap' } : { outcome: 'failed', attempts: attempt - 1, cost_usd: Number(cost.toFixed(4)), error });
        return save();
      }
      const t0 = o.now();
      let runCost = RESERVE_USD; // shortcut: a run that throws without its cost counts as a full reserve; the console has the true figure
      let guide: Guide | undefined;
      try {
        let done: number | undefined;
        const g = await o.runOne(e.app, (ev) => void (ev.type === 'done' && (done = ev.cost_usd)));
        runCost = done ?? g.meta.run.cost_usd;
        guide = valid(g, e.slug);
      } catch (err) {
        const c = (err as { cost_usd?: unknown }).cost_usd;
        if (typeof c === 'number') runCost = c; // runGuide's RunError carries what the failed run spent
        error = message(err);
        o.log(`${e.slug} attempt ${attempt} failed: ${error}`);
        if (early.has(e.slug) && ++earlyFailures > EARLY.maxFailures && !halted) {
          halted = true;
          stopped = `Stopped early: ${earlyFailures} failed runs among the first ${EARLY.apps} apps.`;
          o.log(stopped);
        }
      }
      cost += runCost;
      release(hold, runCost);
      const seconds = Math.round((o.now() - t0) / 100) / 10;
      if (guide) {
        const share = verifiedShare(guide);
        row(e, { outcome: 'written', attempts: attempt, cost_usd: Number(cost.toFixed(4)), seconds, claims: share.m, confirmed: share.n, total_claims: claimsOf(guide).length });
        save(); // the row first: a kill before the file is written leaves an app to rerun, never a file counted as skipped
        o.store.writeGuide(e.slug, guide);
        o.log(`${e.slug}: written, ${share.n} of ${share.m} confirmed, ${cost.toFixed(3)} USD, ${seconds} s`);
        return;
      }
      row(e, { outcome: 'failed', attempts: attempt, cost_usd: Number(cost.toFixed(4)), seconds, error });
      save(); // the spend is on disk before the retry starts
    }
  };

  let next = 0;
  const worker = async () => {
    while (next < todo.length) await runApp(todo[next++]);
  };
  await Promise.all(Array.from({ length: Math.max(1, o.concurrency) }, worker));
  save();
  return o.store.load() ?? { max_usd: o.maxUsd, spent_usd: spent, updated_at: '', stopped, apps: [...rows.values()] };
}

/** results.json and data/batch/guides/ on disk. */
export function fileStore(dir = 'data/batch'): Store {
  const results = `${dir}/results.json`;
  // A kill mid-write can leave *.json.tmp files behind; the loader ignores them, but git add would not.
  for (const d of [dir, `${dir}/guides`]) if (existsSync(d)) for (const f of readdirSync(d)) if (f.endsWith('.json.tmp')) rmSync(`${d}/${f}`);
  const put = (path: string, data: unknown) => {
    writeFileSync(path + '.tmp', JSON.stringify(data, null, 2) + '\n');
    renameSync(path + '.tmp', path); // a kill mid-write never leaves half a file
  };
  return {
    load: () => (existsSync(results) ? (JSON.parse(readFileSync(results, 'utf8')) as Results) : undefined),
    save: (r) => put(results, r),
    hasGuide: (slug) => existsSync(`${dir}/guides/${slug}.json`),
    writeGuide: (slug, guide) => {
      mkdirSync(`${dir}/guides`, { recursive: true });
      put(`${dir}/guides/${slug}.json`, guide);
    },
  };
}

async function main() {
  const { values } = parseArgs({
    options: { 'max-usd': { type: 'string' }, concurrency: { type: 'string', default: '3' }, redo: { type: 'boolean', default: false }, 'new-cap': { type: 'boolean', default: false }, apps: { type: 'string' }, fake: { type: 'boolean', default: false } },
  });
  const maxUsd = Number(values['max-usd']);
  const concurrency = Number(values.concurrency);
  if (!(maxUsd > 0) || !(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 5)) {
    console.error('usage: scripts/batch.ts --max-usd <USD> [--concurrency 1-5, default 3] [--redo] [--new-cap] [--apps a,b] [--fake]');
    process.exit(1);
  }
  let list = JSON.parse(readFileSync('data/batch/list.json', 'utf8')) as Entry[];
  if (values.apps) {
    const want = values.apps.split(',').map((s) => s.trim());
    list = list.filter((e) => want.includes(e.slug));
  }
  let runOne: RunOne;
  if (values.fake) {
    // --fake: no API calls. Each app gets a copy of an eval run's GitHub agent guide renamed to it, at 0.20 USD; writes go to test-results/.
    const base = JSON.parse(readFileSync('eval/results/2026-12-06-3-guides/github.json', 'utf8')) as Guide;
    runOne = async (app) => {
      const e = list.find((x) => x.app === app)!;
      const g = structuredClone(base);
      Object.assign(g.meta, { slug: e.slug, app: e.app, toolkit: e.slug });
      g.meta.run.cost_usd = 0.2;
      return g;
    };
  } else {
    const { runGuide } = await import('../agent/run');
    const deps = { anthropic: new Anthropic(), fetch, now: Date.now, log: (m: string, d?: unknown) => console.error(`log: ${m}`, d === undefined ? '' : JSON.stringify(d)) };
    runOne = (query, sink) => runGuide(query, sink, deps); // the live agent and its verifier pass, as fn/handler.ts runs them
  }
  const dir = values.fake ? 'test-results/batch-fake' : 'data/batch';
  mkdirSync(dir, { recursive: true });
  const out = await runBatch(list, { maxUsd, concurrency, redo: values.redo, newCap: values['new-cap'], runOne, store: fileStore(dir), now: Date.now, log: (m) => console.log(m) });
  const count = (o: Outcome) => out.apps.filter((a) => a.outcome === o).length;
  console.log(`\nwritten ${count('written')}, failed ${count('failed')}, not run ${count('not_run')}, skipped ${count('skipped')}, refused ${count('refused')}. Spent ${out.spent_usd.toFixed(3)} USD of ${maxUsd}. ${out.stopped}\nWrote ${dir}/results.json`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
