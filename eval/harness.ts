// Runs the live agent over the hand-checked apps one at a time, within a spend cap (spec sections 10 and 12).
import type { RunEvent } from '../shared/events';
import { claimsOf, Guide, verifiedShare } from '../shared/guide';
import type { EvalRow } from '../shared/report';
import { type AppResult, compareGuides, type Fact, type FactVerdict, factRows } from './compare';

export type RunOne = (query: string, sink: (event: RunEvent) => void | Promise<void>) => Promise<Guide>;
/** Judges the key facts. On failure it may throw an error carrying cost_usd, the spend of the calls that did return. */
export type Judge = (guide: Guide, facts: Fact[]) => Promise<{ verdicts: FactVerdict[]; cost_usd: number; split_votes: number }>;
/** An app to run, or why it cannot be run (no hand-checked guide or no key facts yet). */
export type Case = { slug: string; expected: Guide; facts: Fact[] } | { slug: string; error: string };

type Options = {
  maxUsd: number;
  runOne: RunOne;
  judge: Judge;
  now: () => number;
  log: (message: string) => void;
  onApp?: (apps: AppResult[], spentUsd: number, retries: number) => void; // after each app, so a crash keeps what was spent
};
type Out = { apps: AppResult[]; spent_usd: number; stopped: string; retries: number };

// The reservation per run of spec section 7: the least the next run is assumed to cost, and what a run that died without a cost counts as.
const RESERVE_USD = 0.6;
const JUDGE_TRIES = 3;
// Our own site and repo: a generated guide that cites them copied the hand-checked answer.
const OWN = /^https?:\/\/(oauth-app-readiness\.ojassuniljoshi\.workers\.dev|(www\.)?github\.com\/gagdrag)(\/|$)/i;

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));
const runRow = (slug: string, got: string): EvalRow => ({ slug, field: 'run', expected: 'valid guide', got, agree: false });
const failed = (slug: string, error: string, attempts: number): AppResult => ({
  slug, ok: false, error, attempts, split_votes: 0, tested: 0, seconds_to_guide: 0, cost_usd: 0, verified: { n: 0, m: 0 }, rows: [runRow(slug, error)], facts: [],
});

/** The judge, retried on its own up to JUDGE_TRIES times. No verdicts when every try failed; error says why. */
async function judgeOnce(slug: string, guide: Guide, facts: Fact[], o: Pick<Options, 'judge' | 'log'>) {
  let spent = 0;
  let error = '';
  for (let i = 0; i < JUDGE_TRIES; i++) {
    try {
      const judged = await o.judge(guide, facts);
      return { spent: spent + judged.cost_usd, verdicts: judged.verdicts, split_votes: judged.split_votes, error: '' };
    } catch (err) {
      error = `judge failed: ${message(err)}`;
      spent += (err as { cost_usd?: number }).cost_usd ?? 0;
      o.log(`${slug} judge call ${i + 1} failed: ${message(err)}`);
    }
  }
  return { spent, verdicts: [], split_votes: 0, error };
}
const judgeRow = (slug: string, error: string): EvalRow[] =>
  error ? [{ slug, field: 'judge', expected: 'judge verdicts', got: error, agree: false, scored: false }] : [];

/** The guide as the agent's own work for this app, or an error. */
function checked(guide: Guide, slug: string): Guide {
  const parsed = Guide.safeParse(guide);
  if (!parsed.success) throw new Error(`invalid guide: ${parsed.error.issues.map((i) => i.message).join('; ')}`);
  const g = parsed.data;
  if (g.meta.badge !== 'agent_generated') throw new Error(`the guide's badge is ${g.meta.badge}, not agent_generated`);
  if (g.meta.slug !== slug) throw new Error(`the guide is for ${g.meta.slug}, not ${slug}`);
  const own = claimsOf(g).flatMap((f) => f.claim.sources.map((s) => s.url)).find((u) => OWN.test(u));
  if (own) throw new Error(`the guide cites our own work: ${own}`);
  return g;
}

export async function runApps(cases: Case[], o: Options): Promise<Out> {
  const apps: AppResult[] = [];
  let spent = 0;
  let dearest = 0;
  let retries = 0; // spec section 10: one failed run may be retried once, in the whole eval
  const push = (a: AppResult) => {
    apps.push(a);
    o.onApp?.(apps, spent, retries);
  };
  for (const c of cases) {
    if ('error' in c) {
      push(failed(c.slug, c.error, 0));
      continue;
    }
    let attempt = 0;
    let error = '';
    let got: { guide: Guide; seconds: number; cost: number; verified: { n: number; m: number } } | undefined;
    while (!got) {
      const next = Math.max(dearest, RESERVE_USD);
      if (spent + next > o.maxUsd) {
        if (attempt) push(failed(c.slug, error, attempt));
        return { apps, spent_usd: spent, retries, stopped: `Stopped before ${c.slug}: ${spent.toFixed(2)} USD spent, the next run may cost ${next.toFixed(2)}, the cap is ${o.maxUsd}.` };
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
        const g = checked(guide, c.slug);
        got = { guide: g, seconds, cost, verified: done?.verified ?? verifiedShare(g) };
      } catch (err) {
        error = message(err);
        o.log(`${c.slug} attempt ${attempt} failed: ${error}`);
      }
      spent += cost;
      dearest = Math.max(dearest, cost);
      if (got) break;
      if (retries >= 1) break;
      retries++;
    }
    if (!got) {
      push(failed(c.slug, error, attempt));
      continue;
    }

    // A judge failure never reruns the agent or makes a valid guide invalid.
    const judged = await judgeOnce(c.slug, got.guide, c.facts, o);
    spent += judged.spent;
    push({
      slug: c.slug,
      ok: true,
      error: judged.error,
      attempts: attempt,
      split_votes: judged.split_votes,
      tested: claimsOf(got.guide).filter((f) => f.claim.level === 'tested').length,
      seconds_to_guide: got.seconds,
      cost_usd: got.cost,
      verified: got.verified,
      rows: [...compareGuides(c.expected, got.guide, c.facts, judged.verdicts), ...judgeRow(c.slug, judged.error)],
      facts: judged.verdicts,
    });
  }
  return { apps, spent_usd: spent, stopped: '', retries };
}

/**
 * Judges the saved guides of a finished run again, without running the agent. Only the fact rows, the judge row, the facts, split votes
 * and error change; failed runs are kept as they are. Stops before an app when the dearest judging so far would cross maxUsd.
 */
export async function rejudgeApps(
  apps: AppResult[],
  load: (slug: string) => { guide: Guide; facts: Fact[] },
  o: Pick<Options, 'judge' | 'log' | 'maxUsd'>,
): Promise<{ apps: AppResult[]; spent_usd: number; stopped: string }> {
  const out: AppResult[] = [];
  let spent = 0;
  let dearest = 0;
  for (const a of apps) {
    if (!a.ok) {
      out.push(a);
      continue;
    }
    if (spent + dearest > o.maxUsd)
      return { apps: out, spent_usd: spent, stopped: `Stopped before ${a.slug}: ${spent.toFixed(3)} USD spent, the next app may cost ${dearest.toFixed(3)}, the cap is ${o.maxUsd}.` };
    const { guide, facts } = load(a.slug);
    const judged = await judgeOnce(a.slug, guide, facts, o);
    spent += judged.spent;
    dearest = Math.max(dearest, judged.spent);
    const kept = a.rows.filter((r) => !r.field.startsWith('fact_') && r.field !== 'judge');
    out.push({ ...a, error: judged.error, split_votes: judged.split_votes, facts: judged.verdicts, rows: [...kept, ...factRows(a.slug, facts, judged.verdicts), ...judgeRow(a.slug, judged.error)] });
  }
  return { apps: out, spent_usd: spent, stopped: '' };
}
