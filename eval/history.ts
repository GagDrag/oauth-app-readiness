// Which eval result files go into the report, newest first, and the short history entry of each (spec section 10).
import type { RunEntry } from '../shared/report';
import { type AppResult, coversHandChecked, passTable } from './compare';

/** An eval/results/<file>.json as eval/run.ts writes it; a re-judge also names the run it re-judges. */
export type Result = {
  run_at: string;
  judged_at?: string;
  rejudge_of?: string;
  note?: string;
  fake: boolean;
  finished?: boolean;
  spent_usd: number;
  rejudge_usd?: number;
  retries: number;
  apps: AppResult[];
};
export type ResultFile = { path: string; result: Result };

/** The real, finished runs of the 13 hand-checked apps, newest first (a re-judge by when it was judged), and why each other file was left out. */
export function publishable(files: ResultFile[]) {
  const skipped: string[] = [];
  const kept: ResultFile[] = [];
  for (const f of files) {
    if (f.result.fake) skipped.push(`${f.path}: a --fake run`);
    else if (f.result.finished === false || !coversHandChecked(f.result.apps)) skipped.push(`${f.path}: not a finished run of the 13 hand-checked apps, each once with a valid guide`);
    else kept.push(f);
  }
  const at = (f: ResultFile) => f.result.judged_at ?? f.result.run_at;
  return { kept: kept.sort((a, b) => at(b).localeCompare(at(a))), skipped };
}

/** One row of the report's run history. A re-judge's spend is its judge calls only; the run it re-judges has its own row. */
export function runEntry({ path, result }: ResultFile): RunEntry {
  const checks = passTable(result.apps);
  return {
    run_at: result.run_at,
    ...(result.judged_at ? { judged_at: result.judged_at } : {}),
    source: path,
    note: [result.note, result.rejudge_of && `re-judge of ${result.rejudge_of}`].filter(Boolean).join('; '),
    checks,
    passed: checks.every((c) => c.pass),
    spent_usd: result.rejudge_of ? (result.rejudge_usd ?? 0) : result.spent_usd,
  };
}
