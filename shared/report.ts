// The verification report behind /report (spec section 10).
import * as z from 'zod';
import { Day, FieldNote } from './guide';

export const EvalRow = z.strictObject({
  slug: z.string(),
  field: z.string(), // difficulty, band_own_account, band_limited, band_unlimited, cost_to_unlimited, traction_gate, customer_approval, fact_1..fact_5
  expected: z.string(),
  got: z.string(),
  agree: z.boolean(),
  scored: z.boolean().optional(), // false: left out of the pass count, e.g. a band the hand-checked guide marks unknown, or a failed judge
});

export const HandCheck = z.strictObject({
  slug: z.string(),
  claim: z.string(),
  outcome: z.enum(['confirmed', 'corrected', 'could_not_verify']),
  before: z.string(),
  after: z.string(), // same as before unless corrected
  source: z.string(),
  checked_on: Day,
});

const Check = z.strictObject({ check: z.string(), need: z.string(), got: z.string(), pass: z.boolean() });

// The numbers of the eval run behind evals that the pass criteria need beyond the rows. Written by scripts/build-report.ts.
export const EvalRun = z.strictObject({
  run_at: z.string(), // ISO time the run started
  fake: z.boolean(), // true for an eval/run.ts --fake run: not real numbers
  apps: z.number().int(), // apps in the run
  valid: z.number().int(), // runs that finished with a valid guide
  tested: z.number().int(), // claims at level tested across the generated guides
  median_verified_share: z.number().min(0).max(1).nullable(), // null when no run finished
  median_cost_usd: z.number().nullable(),
  median_seconds_to_guide: z.number().nullable(),
  target_seconds: z.number(), // latency target the median time is held to (docs/measurements/t00.md)
  spent_usd: z.number(), // agent runs, failed attempts and judge calls that returned usage; an API call that errors before any usage is not counted
  retries: z.number().int(), // failed runs retried; spec section 10 allows one per eval run
  split_votes: z.number().int(), // key facts whose valid judge votes had no majority: a three-way split, or 1 to 1 of two votes (counted as missing)
  dropped_votes: z.number().int(), // judge votes dropped as malformed or failed; a fact needs at least two valid votes
  checks: z.array(Check), // the pass table, one row per criterion
  passed: z.boolean(), // every check passed
  note: z.string().optional(), // shown next to the verdict on /report, e.g. "early round" or "re-judge of <run>"
});

// One published eval run in the report's history (eval/history.ts), FAILs included.
export const RunEntry = z.strictObject({
  run_at: z.string(), // ISO time the run started
  judged_at: z.string().optional(), // a re-judge: when its saved guides were judged again
  source: z.string(), // the result file, eval/results/<file>.json
  note: z.string(), // e.g. "early round", "re-judge of <run>"; empty for none
  checks: z.array(Check),
  passed: z.boolean(),
  spent_usd: z.number(), // what this result cost; a re-judge counts only its judge calls
});

export const Report = z.strictObject({
  updated_on: Day,
  evals: z.array(EvalRow),
  hand_checks: z.array(HandCheck),
  field_notes: z.array(FieldNote.extend({ slug: z.string() })),
  eval_run: EvalRun.optional(), // optional so reports built before it still parse
  runs: z.array(RunEntry).optional(), // every published run, newest first; runs[0] is eval_run
});

export type EvalRow = z.infer<typeof EvalRow>;
export type EvalRun = z.infer<typeof EvalRun>;
export type RunEntry = z.infer<typeof RunEntry>;
export type HandCheck = z.infer<typeof HandCheck>;
export type Report = z.infer<typeof Report>;
