// Which eval result files go into the report, newest first, and the short history entry of each (spec section 10).
import type { RunEntry } from '../shared/report';
import { type AppResult, type Check, holdsEachOnce, passTable } from './compare';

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
  pass?: Check[]; // the pass table as computed when the file was written
  apps: AppResult[];
};
export type ResultFile = { path: string; result: Result };

/**
 * The real, finished runs that hold each of the 13 hand-checked apps once (failed apps included: that run is a FAIL and is shown),
 * newest run first and, within a run, its newest judgement first; and why each other file was left out.
 */
export function publishable(files: ResultFile[]) {
  const skipped: string[] = [];
  const kept: ResultFile[] = [];
  for (const f of files) {
    if (f.result.fake) skipped.push(`${f.path}: a --fake run`);
    else if (f.result.finished === false) skipped.push(`${f.path}: not finished`);
    else if (!holdsEachOnce(f.result.apps)) skipped.push(`${f.path}: does not hold each of the 13 hand-checked apps once`);
    else kept.push(f);
  }
  const order = (a: ResultFile, b: ResultFile) =>
    b.result.run_at.localeCompare(a.result.run_at) || (b.result.judged_at ?? '').localeCompare(a.result.judged_at ?? '');
  return { kept: kept.sort(order), skipped };
}

/** One row of the report's run history. A re-judge's spend is its judge calls only; the run it re-judges has its own row. */
export function runEntry({ path, result }: ResultFile): RunEntry {
  const checks = result.pass ?? passTable(result.apps); // the saved table, so a later rule change never rewrites an old run
  return {
    run_at: result.run_at,
    ...(result.judged_at ? { judged_at: result.judged_at } : {}),
    source: path,
    note: [result.note, result.rejudge_of && `re-judge of ${result.rejudge_of} by ${result.judge_model ?? 'claude-haiku-5-5'}`, result.completed].filter(Boolean).join('; '),
    checks,
    passed: checks.every((c) => c.pass),
    spent_usd: result.rejudge_of ? (result.rejudge_usd ?? 0) : result.spent_usd,
  };
}
