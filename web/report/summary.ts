// What /report shows from data/report.json. The pass rule itself lives only in eval/compare.ts; this file reads its result.
import agents from '../../eval/results/agents.json' with { type: 'json' };
import type { EvalRow, EvalRun, Report, RunEntry } from '../../shared/report';

export type Outcome = 'agree' | 'partial' | 'disagree' | 'unscored' | 'not_judged';
const NO_DATA = 'No data';

/**
 * Exact or stated: agree. Agreed but not exact (a band one apart), or a fact stated in part: partial. A fact the judge never judged:
 * not_judged. Other scored: false rows: unscored. Otherwise (a missing or contradicted fact too) disagree.
 */
export function cellOutcome(r: EvalRow): Outcome {
  if (r.field.startsWith('fact_') && r.got === 'not judged') return 'not_judged';
  if (r.scored === false) return 'unscored';
  if (r.field.startsWith('fact_')) return r.got === 'stated' ? 'agree' : r.got === 'partial' ? 'partial' : 'disagree';
  return r.agree ? (r.expected === r.got ? 'agree' : 'partial') : 'disagree';
}

const FACTS_PER_APP = 5; // spec section 10: 5 key facts per app
const FACT_COUNTS = ['stated', 'partial', 'missing', 'contradicted', 'not judged'] as const;
const factCounts = (rows: EvalRow[]) => {
  const n = (got: string) => rows.filter((r) => r.field.startsWith('fact_') && r.got === got).length;
  return { stated: n('stated'), partial: n('partial'), missing: n('missing'), contradicted: n('contradicted'), not_judged: n('not judged') };
};

/**
 * Agreement per field (unscored rows left out), every app, why each failed run failed (rows with field "run"),
 * and the key fact verdicts per app and in total, with why the judge failed (rows with field "judge").
 */
export function summarize(report: Report) {
  const runs = report.evals.filter((r) => r.field === 'run');
  const rows = report.evals.filter((r) => r.field !== 'run' && r.field !== 'judge');
  const fields = [...new Set(rows.map((r) => r.field))].map((field) => {
    const outcomes = rows.filter((r) => r.field === field).map(cellOutcome);
    const n = (o: Outcome) => outcomes.filter((x) => x === o).length;
    return { field, agree: n('agree'), partial: n('partial'), disagree: n('disagree') };
  });
  const apps = [...new Set(report.evals.map((r) => r.slug))];
  const failed = Object.fromEntries(runs.map((r) => [r.slug, r.got]));
  const judged = report.evals.filter((r) => r.field.startsWith('fact_') && FACT_COUNTS.includes(r.got as (typeof FACT_COUNTS)[number]));
  const factApps = apps
    .filter((slug) => slug in failed || judged.some((r) => r.slug === slug))
    .map((slug) =>
      slug in failed
        ? { slug, ...factCounts([]), not_judged: FACTS_PER_APP, judge: failed[slug].startsWith('not run') ? failed[slug] : `no guide: ${failed[slug]}` } // a failed or not-run app's facts are not judged, so the columns add up to 65
        : { slug, ...factCounts(judged.filter((r) => r.slug === slug)), judge: report.evals.find((r) => r.slug === slug && r.field === 'judge')?.got ?? '' },
    );
  const sum = (k: keyof ReturnType<typeof factCounts>) => factApps.reduce((n, a) => n + a[k], 0);
  const facts = {
    apps: factApps,
    total: { stated: sum('stated'), partial: sum('partial'), missing: sum('missing'), contradicted: sum('contradicted'), not_judged: sum('not_judged') },
  };
  return { fields, apps, failed, facts };
}

/** How many checks of the bar a run cleared, from its pass table: "7 of 9 checks cleared, 2 missed", or "All 9 checks cleared". */
const cleared = (checks: { pass: boolean }[]) => {
  const missed = checks.filter((c) => !c.pass).length;
  return missed ? `${checks.length - missed} of ${checks.length} checks cleared, ${missed} missed` : `All ${checks.length} checks cleared`;
};

/** The headline facts of the eval run; "No data" for each when the report has no eval run. */
export function headline(run: EvalRun | undefined) {
  if (!run) return { verdict: 'Not decided yet', fake: false, note: '', date: NO_DATA, spent: NO_DATA, retries: NO_DATA, splitVotes: NO_DATA, droppedVotes: NO_DATA };
  return {
    verdict: cleared(run.checks),
    fake: run.fake,
    note: run.note ?? '',
    date: run.run_at.slice(0, 10),
    spent: `${run.spent_usd.toFixed(2)} USD`,
    retries: String(run.retries),
    splitVotes: String(run.split_votes),
    droppedVotes: String(run.dropped_votes),
  };
}

/** Source: eval/results/agents.json. The result file whose agent the live site runs now: the hybrid, merged as pull request #42 (eval/results/agents.json). */
export const LIVE_FILE = '2026-12-07-2.json';
type AgentEntry = { file: string; agent: string; commit: string; live: boolean };
const entryOf = (source: string) => (agents as AgentEntry[]).find((a) => source.split('/').at(-1) === a.file);
const liveCommit = (agents as AgentEntry[]).find((a) => a.file === LIVE_FILE)?.commit;
/** True when the run measured the agent the live site runs now (same commit as LIVE_FILE's run). */
export const isLive = (r: { source: string }) => !!liveCommit && entryOf(r.source)?.commit === liveCommit;
/** The line every run carries: whether it measured the agent the site runs now. The run's note names the agent. */
export const agentLine = (r: { source: string }) =>
  isLive(r) ? 'This run measured the agent the site runs now.' : 'This run did not measure the agent the site runs now; its note names the agent it measured.';

/** Short names for the pass criteria in the summary; a criterion not listed keeps its own name. */
const SHORT: Record<string, string> = {
  'Runs that finish with a valid guide': 'runs with a guide',
  'Tested levels in generated guides': 'no Tested level',
  'Difficulty exact': 'difficulty',
  'Stage bands agree': 'stage bands',
  'Key facts stated': 'key facts',
  'Key facts contradicted': 'few contradicted facts',
  'Median verified share': 'verified share',
  'Median cost': 'cost',
  'Median time to guide on screen': 'time to guide',
};
const short = (check: string) => SHORT[check] ?? check.toLowerCase();
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs.join(''));
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const head = (s: string) => s.split(/[;,]/)[0].trim(); // "27 of 65 stated; 14 partial, ..." -> "27 of 65 stated"

/** The newest run of the agent the live site runs: the run the summary speaks of. */
export const liveRun = (report: Report): RunEntry | undefined => (report.runs ?? []).find(isLive);

/**
 * The newest live-agent run, every number read from its pass table: how many checks of the bar it cleared, then each check it
 * missed with what it got and what it needed, the biggest miss first. Empty when there is no such run.
 */
export function runLine(run: RunEntry | undefined): string {
  if (!run) return '';
  const n = run.checks.length;
  const pass = run.checks.filter((c) => c.pass).length;
  const num = (s: string) => Number(s.match(/[\d.]+/)?.[0] ?? 0);
  const fail = run.checks.filter((c) => !c.pass).sort((a, b) => Math.abs(num(b.got) - num(b.need)) - Math.abs(num(a.got) - num(a.need)));
  // "23 of 65 stated" against "at least 46 of 65" -> "23 of 65 against 46 needed"
  const missed = fail.map((c) => `${short(c.check)}, ${head(c.got).replace(/ stated$/, '')} against ${c.need.replace(/^at least /, '').replace(/ of \d+$/, '')} needed`);
  return [
    `The newest run cleared ${pass} of the ${n} checks of my own bar (${Math.round((100 * pass) / n)}%).`,
    // a serial comma, since each miss has a comma of its own
    fail.length ? `The ${WORDS[fail.length] ?? fail.length} it missed: ${missed.length > 1 ? `${missed.slice(0, -1).join(', ')}, and ${missed.at(-1)}` : missed[0]}.` : 'It missed none.',
  ].join(' ');
}

/** Source: data/handcheck (the text). Three corrections a provider-savvy reader finds telling, picked by app and claim. */
export const EXAMPLES = [
  ['github', 'Marketplace review time'],
  ['gmail', 'Track 1 production time'],
  ['hubspot', 'Free accounts count toward the 3 installs'],
] as const;
export const examples = (report: Report) => EXAMPLES.flatMap(([slug, claim]) => report.hand_checks.filter((c) => c.slug === slug && c.claim === claim).slice(0, 1));

/** data/batch/results.json as scripts/batch.ts writes it (the fields /report reads). */
export type BatchResults = { spent_usd: number; apps: { outcome: string; cost_usd: number; seconds: number; claims: number; confirmed: number }[] };
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};
const num = (n: number) => n.toLocaleString('en-US'); // 1,437 as the README writes it
/** The batch run in one line, from its results file (docs/measurements/t17.md): how many were written, the spend, median cost and time. */
export function batchLine(b: BatchResults): string {
  const w = b.apps.filter((a) => a.outcome === 'written');
  return `The batch of agent drafts: ${w.length} of ${b.apps.length} written, ${b.spent_usd.toFixed(2)} USD in all, a median of ${median(w.map((a) => a.cost_usd)).toFixed(2)} USD and ${median(w.map((a) => a.seconds)).toFixed(1)} s per guide.`;
}
/** The agent drafts as the library holds them now (GET /api/guides, after the re-verify): claims confirmed and drafts under half. */
export function draftLine(rows: { badge: string; verified: { n: number; m: number } }[]): string {
  const drafts = rows.filter((r) => r.badge === 'agent_generated');
  if (!drafts.length) return '';
  const n = drafts.reduce((s, r) => s + r.verified.n, 0);
  const m = drafts.reduce((s, r) => s + r.verified.m, 0);
  const under = drafts.filter((r) => r.verified.n < r.verified.m / 2).length;
  return `The ${num(drafts.length)} agent drafts in the library now (the batch and live runs): the verifier confirmed ${num(n)} of their ${num(m)} claims with a web source (${((100 * n) / (m || 1)).toFixed(1)}%), and ${num(under)} have under half their claims confirmed.`;
}
/** Source: docs/measurements/t17-unreachable.md "Re-verify (2026-12-07)" and docs/measurements/t17.md "After the re-verify". */
export const REVERIFY = { all: 320, confirmed: 92, downgraded: 50, disputed: 2, still: 176, before: 1345, after: 1437, of: 2218 };
export const reverifyText = (r = REVERIFY) =>
  `fixed its quote check and re-checked all ${r.all} claims: ${r.confirmed} confirmed, ${r.downgraded} downgraded, ${r.disputed} disputed, ${r.still} still could not be re-checked. The drafts went from ${num(r.before)} to ${num(r.after)} confirmed of ${num(r.of)}`;
/**
 * Why the bar is not fully met yet. Sources: median time to guide and the 20 to 15 swing, docs/measurements/t27.md; the 26 of 41
 * key facts on pages never read, the 1.5 searches and 1 fetch, and the deeper-research try (variant 2), docs/measurements/t16-round2.md
 * section 2; the label and verified share, docs/adr/0012-batch-runs-without-the-eval-gate.md. The README eval section holds the same text.
 */
export const WHY_NOT_MET = "The bar compares the agent's guides for 13 apps, on screen in a median of 40.5 seconds each in the newest run, with the guides I checked by hand for the same apps, and a run passes only when all 9 checks hold in that one run. When an agent read every key fact that run 2 did not state, 26 of the 41 sat on a provider page the research never searched or fetched, such as a stated review time or a clause in the terms; the 8 research calls recorded then made a median of 1.5 searches and 1 successful fetch each. Runs also vary: the same first request on 9 apps stated 20 key facts in one run and 15 in the next. One try at deeper research, on 3 apps, raised the key facts stated there from 3 to 7 of 15 by the measuring agent's count, but with retries it cost 0.47 to 0.49 USD and 66 to 70 seconds a guide on 2 of them, and the verified share fell, so it was not shipped. What might get there, not yet tried or measured: deeper research per app that does not cost the verified share, or feeding setup-attempt findings back to the agent. Until an agent clears all 9 checks, the bar is a target that sets the label: any guide not checked by hand is shown as \"Agent draft, not hand-checked\", with its verified share, so a reader knows what to check.";

/** Source: docs/measurements/t27.md (every number) and the owner's merge decision for pull request #42. */
export const RUNS_4_AND_5 =
  "Runs 4 and 5, on 7 December: run 4 measured a candidate that asks for code-checked quotes on every research request; it was not merged. Run 5 measured the hybrid: the main agent's research request first, and the quotes request only when the first comes back with no citations. The owner's rule for merging it asked for at least run 3's 27 key facts stated; on the same 11 apps the hybrid stated 22, so it missed that rule. The owner merged it anyway: the same unchanged first request, on the 9 apps where no retry ran, fell from 20 to 15 stated facts between two runs, which the owner read as run-to-run noise; no run ended without a guide (13 eval apps and 4 direct runs); and it had 0 contradicted facts and 31 of 38 stage bands, against run 3's 28 (the bar is 32). Known limit: LinkedIn's first request came back with 1 cited line, so no retry ran, and its guide has 1 sourced claim of 27.";
/** Source: docs/redteam.md, "Headline": 10 unfamiliar apps through the live flow on a local stack, 7 Dec 2026. */
export const RED_TEAM = { apps: 10, first: 8, retry: 9 };

/** The runs before the latest, newest first, as one short line each; the latest is shown in full. */
export function history(report: Report) {
  return (report.runs ?? []).slice(1).map((r) => ({
    agent: isLive(r) ? 'yes' : 'no',
    date: r.run_at.slice(0, 10),
    note: r.note,
    verdict: r.passed ? 'Pass' : 'Fail',
    checks: `${r.checks.filter((c) => c.pass).length} of ${r.checks.length}`,
    spent: `${r.spent_usd.toFixed(2)} USD`,
    source: r.source,
  }));
}
