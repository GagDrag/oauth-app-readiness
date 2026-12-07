// Which eval result files go into the report, newest first, and the short history entry of each (spec section 10).
import type { EvalRow, RunEntry } from '../shared/report';
import { type AppResult, APPS, type Check, HAND_CHECKED, holdsEachOnce, passTable } from './compare';

/** An eval/results/<file>.json as eval/run.ts writes it; a re-judge also names the run it re-judges. */
export type Result = {
  run_at: string;
  judged_at?: string;
  rejudge_of?: string;
  note?: string;
  judge_model?: string;
  completed?: string; // how a judging stopped by its cap was completed, e.g. apps judged in a second call; shown in the note // absent in files written before T16 round 3: Claude Haiku 5.5
  fake: boolean;
  finished?: boolean;
  max_usd: number;
  spent_usd: number;
  rejudge_usd?: number;
  retries: number;
  stopped?: string;
  requested?: string[]; // the slugs the run set out to do (--apps or all 13); absent in files written before T16 run 3
  pass?: Check[]; // the pass table as computed when the file was written
  apps: AppResult[];
};
export type ResultFile = { path: string; result: Result };
/** One entry of eval/results/agents.json: the agent a result file measured. live: it was main's agent (the one the site runs) when the run was made. */
export type Agent = { file: string; agent: string; commit: string; live: boolean };

/**
 * The real, finished runs that hold each of the 13 hand-checked apps once (failed apps included: that run is a FAIL and is shown),
 * plus real runs the spend cap stopped early (always a FAIL, see runEntry),
 * newest run first and, within a run, its newest judgement first; and why each other file was left out.
 */
export function publishable(files: ResultFile[]) {
  const skipped: string[] = [];
  const kept: ResultFile[] = [];
  for (const f of files) {
    if (f.result.fake) skipped.push(`${f.path}: a --fake run`);
    else if (f.result.finished === false) skipped.push(`${f.path}: not finished`);
    else if (!holdsEachOnce(f.result.apps) && !stoppedEarly(f.result)) skipped.push(`${f.path}: does not hold each of the 13 hand-checked apps once`);
    else kept.push(f);
  }
  const order = (a: ResultFile, b: ResultFile) =>
    b.result.run_at.localeCompare(a.result.run_at) || (b.result.judged_at ?? '').localeCompare(a.result.judged_at ?? '');
  return { kept: kept.sort(order), skipped };
}

/**
 * A run that set out to do all 13 hand-checked apps and was stopped by the spend cap after at least one. A file written before
 * requested existed counts only when its apps are the first hand-checked apps, in order. A --apps subset run or a 0-app run does not count.
 */
const stoppedEarly = (r: Result) =>
  !!r.stopped &&
  r.apps.length >= 1 &&
  r.apps.length < APPS &&
  (r.requested ? HAND_CHECKED.every((s) => r.requested!.includes(s)) : true) &&
  new Set(r.apps.map((a) => a.slug)).size === r.apps.length &&
  (r.requested ? r.apps.every((a) => HAND_CHECKED.includes(a.slug)) : r.apps.every((a, i) => a.slug === HAND_CHECKED[i]));

/** The eval rows of a run, plus a not-run row for each hand-checked app a stopped run never reached, so /report counts its facts as not judged. */
export function evalRows(r: Result): EvalRow[] {
  const missing = stoppedEarly(r) ? HAND_CHECKED.filter((s) => !r.apps.some((a) => a.slug === s)) : [];
  return [...r.apps.flatMap((a) => a.rows), ...missing.map((slug) => ({ slug, field: 'run', expected: 'valid guide', got: 'not run: stopped by the spend cap', agree: false }))];
}

/** One row of the report's run history. A re-judge's spend is its judge calls only; the run it re-judges has its own row. */
export function runEntry({ path, result }: ResultFile, agent?: Agent): RunEntry {
  const checks = result.pass ?? passTable(result.apps); // the saved table, so a later rule change never rewrites an old run
  return {
    run_at: result.run_at,
    ...(result.judged_at ? { judged_at: result.judged_at } : {}),
    source: path,
    note: [
      agent && `agent: ${agent.agent}${result.note?.includes(agent.commit) ? '' : ` at ${agent.commit}`}, ${agent.live ? "main's (live) agent at the time" : 'not on main when it ran'}`, // the note may name the commit already
      result.note,
      result.rejudge_of && `re-judge of ${result.rejudge_of} by ${result.judge_model ?? 'claude-haiku-5-5'}`,
      result.completed,
      stoppedEarly(result) && `stopped by the spend cap after ${result.apps.length} of ${APPS} apps`,
    ].filter(Boolean).join('; '),
    checks,
    passed: !stoppedEarly(result) && checks.every((c) => c.pass), // a stopped run cannot pass: valid guides is below 13
    spent_usd: result.rejudge_of ? (result.rejudge_usd ?? 0) : result.spent_usd,
  };
}
