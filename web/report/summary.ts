// What /report shows from data/report.json. The pass rule itself lives only in eval/compare.ts; this file reads its result.
import type { EvalRow, EvalRun, Report } from '../../shared/report';

export type Outcome = 'agree' | 'partial' | 'disagree' | 'unscored';
const NO_DATA = 'No data';

/** Exact or stated: agree. Agreed but not exact (a band one apart), or a missing fact: partial. scored: false: unscored. Otherwise disagree. */
export function cellOutcome(r: EvalRow): Outcome {
  if (r.scored === false) return 'unscored';
  if (r.field.startsWith('fact_')) return r.got === 'stated' ? 'agree' : r.got === 'contradicted' ? 'disagree' : 'partial';
  return r.agree ? (r.expected === r.got ? 'agree' : 'partial') : 'disagree';
}

/** Agreement per field (unscored rows left out), every app, and why each failed run failed (rows with field "run"). */
export function summarize(report: Report) {
  const runs = report.evals.filter((r) => r.field === 'run');
  const rows = report.evals.filter((r) => r.field !== 'run');
  const fields = [...new Set(rows.map((r) => r.field))].map((field) => {
    const outcomes = rows.filter((r) => r.field === field).map(cellOutcome);
    const n = (o: Outcome) => outcomes.filter((x) => x === o).length;
    return { field, agree: n('agree'), partial: n('partial'), disagree: n('disagree') };
  });
  const apps = [...new Set(report.evals.map((r) => r.slug))];
  const failed = Object.fromEntries(runs.map((r) => [r.slug, r.got]));
  return { fields, apps, failed };
}

/** The headline facts of the eval run; "No data" for each when the report has no eval run. */
export function headline(run: EvalRun | undefined) {
  if (!run) return { verdict: 'Not decided yet', fake: false, date: NO_DATA, spent: NO_DATA, retries: NO_DATA, splitVotes: NO_DATA };
  return {
    verdict: run.passed ? 'Pass' : 'Fail',
    fake: run.fake,
    date: run.run_at.slice(0, 10),
    spent: `${run.spent_usd.toFixed(2)} USD`,
    retries: String(run.retries),
    splitVotes: String(run.split_votes),
  };
}
