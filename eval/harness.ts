// Runs the live agent over the hand-checked apps one at a time, within a spend cap (spec sections 10 and 12).
import type { RunEvent } from '../shared/events';
import { claimsOf, Guide, verifiedShare } from '../shared/guide';
import { type AppResult, compareGuides, type Fact, type FactVerdict } from './compare';

export type RunOne = (query: string, sink: (event: RunEvent) => void | Promise<void>) => Promise<Guide>;
export type Judge = (guide: Guide, facts: Fact[]) => Promise<{ verdicts: FactVerdict[]; cost_usd: number }>;
/** An app to run, or why it cannot be run (no hand-checked guide or no key facts yet). */
export type Case = { slug: string; expected: Guide; facts: Fact[] } | { slug: string; error: string };

type Options = { maxUsd: number; runOne: RunOne; judge: Judge; now: () => number; log: (message: string) => void };

// What a run may cost before any run is measured, and what a run that died without a cost counts as: the reservation of spec section 7.
const RESERVE_USD = 0.6;

const failed = (slug: string, error: string, attempts: number): AppResult => ({
  slug, ok: false, error, attempts, tested: 0, seconds_to_guide: 0, cost_usd: 0, verified: { n: 0, m: 0 }, rows: [], facts: [],
});

export async function runApps(cases: Case[], o: Options): Promise<{ apps: AppResult[]; spent_usd: number; stopped: string }> {
  const apps: AppResult[] = [];
  let spent = 0;
  let dearest = 0;
  for (const c of cases) {
    if ('error' in c) {
      apps.push(failed(c.slug, c.error, 0));
      continue;
    }
    let result: AppResult | undefined;
    let error = '';
    let attempt = 0;
    while (!result && attempt < 2) {
      const next = dearest || RESERVE_USD;
      if (spent + next > o.maxUsd) {
        const stopped = `Stopped before ${c.slug}: ${spent.toFixed(2)} USD spent, the next run may cost ${next.toFixed(2)}, the cap is ${o.maxUsd}.`;
        if (attempt) apps.push(failed(c.slug, error, attempt));
        return { apps, spent_usd: spent, stopped };
      }
      attempt++;
      const t0 = o.now();
      let guideAt = 0;
      let done: Extract<RunEvent, { type: 'done' }> | undefined;
      let cost = RESERVE_USD; // shortcut: a run that throws before reporting its cost counts as the reservation; read the console if that happens.
      try {
        const guide = await o.runOne(c.slug, (e) => {
          if (e.type === 'guide' && !guideAt) guideAt = o.now();
          if (e.type === 'done') done = e;
        });
        const seconds = ((guideAt || o.now()) - t0) / 1000;
        cost = done?.cost_usd ?? guide.meta.run.cost_usd;
        const parsed = Guide.safeParse(guide);
        if (!parsed.success) throw new Error(`invalid guide: ${parsed.error.issues.map((i) => i.message).join('; ')}`);
        const judged = await o.judge(parsed.data, c.facts);
        spent += judged.cost_usd;
        result = {
          slug: c.slug,
          ok: true,
          error: '',
          attempts: attempt,
          tested: claimsOf(parsed.data).filter((f) => f.claim.level === 'tested').length,
          seconds_to_guide: seconds,
          cost_usd: cost,
          verified: done?.verified ?? verifiedShare(parsed.data),
          rows: compareGuides(c.expected, parsed.data, c.facts, judged.verdicts),
          facts: judged.verdicts,
        };
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
        o.log(`${c.slug} attempt ${attempt} failed: ${error}`);
      }
      spent += cost;
      dearest = Math.max(dearest, cost);
    }
    apps.push(result ?? failed(c.slug, error, attempt));
  }
  return { apps, spent_usd: spent, stopped: '' };
}
