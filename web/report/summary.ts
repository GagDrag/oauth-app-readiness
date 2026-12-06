// What /report shows from data/report.json. The pass rule itself lives only in eval/compare.ts; this file reads its result.
import type { EvalRow, EvalRun, Report } from '../../shared/report';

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

/** The headline facts of the eval run; "No data" for each when the report has no eval run. */
export function headline(run: EvalRun | undefined) {
  if (!run) return { verdict: 'Not decided yet', fake: false, note: '', date: NO_DATA, spent: NO_DATA, retries: NO_DATA, splitVotes: NO_DATA, droppedVotes: NO_DATA };
  return {
    verdict: run.passed ? 'Pass' : 'Fail',
    fake: run.fake,
    note: run.note ?? '',
    date: run.run_at.slice(0, 10),
    spent: `${run.spent_usd.toFixed(2)} USD`,
    retries: String(run.retries),
    splitVotes: String(run.split_votes),
    droppedVotes: String(run.dropped_votes),
  };
}

/** The runs before the latest, newest first, as one short line each; the latest is shown in full. */
export function history(report: Report) {
  return (report.runs ?? []).slice(1).map((r) => ({
    date: r.run_at.slice(0, 10),
    note: r.note,
    verdict: r.passed ? 'Pass' : 'Fail',
    checks: `${r.checks.filter((c) => c.pass).length} of ${r.checks.length}`,
    spent: `${r.spent_usd.toFixed(2)} USD`,
    source: r.source,
  }));
}
