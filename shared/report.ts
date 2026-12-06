// The verification report behind /report (spec section 10).
import * as z from 'zod';
import { Day, FieldNote } from './guide';

export const EvalRow = z.strictObject({
  slug: z.string(),
  field: z.string(), // difficulty, band_own_account, band_limited, band_unlimited, cost_to_unlimited, traction_gate, customer_approval, fact_1..fact_5
  expected: z.string(),
  got: z.string(),
  agree: z.boolean(),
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

export const Report = z.strictObject({
  updated_on: Day,
  evals: z.array(EvalRow),
  hand_checks: z.array(HandCheck),
  field_notes: z.array(FieldNote.extend({ slug: z.string() })),
});

export type EvalRow = z.infer<typeof EvalRow>;
export type HandCheck = z.infer<typeof HandCheck>;
export type Report = z.infer<typeof Report>;
