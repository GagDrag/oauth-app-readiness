// Field-by-field comparison of a generated guide with its hand-checked guide, and the pass rule (spec section 10).
import { type Guide } from '../shared/guide';
import type { EvalRow } from '../shared/report';

export type Fact = { fact: string; why_it_matters: string; source: string };
export type FactVerdict = { verdict: 'stated' | 'missing' | 'contradicted'; sentence: string };

/** One app in an eval run, as stored in eval/results/<date>.json. */
export type AppResult = {
  slug: string;
  ok: boolean; // finished with a valid guide
  error: string;
  attempts: number;
  tested: number; // claims at level tested in the generated guide
  seconds_to_guide: number;
  cost_usd: number;
  verified: { n: number; m: number };
  rows: EvalRow[];
  facts: FactVerdict[];
};

// Latency target from docs/measurements/t00.md. The spike measured about 47 s but did not change the 150 s target.
export const TARGET_SECONDS = 150;
export const APPS = 13;

const ORDER = ['minutes', 'hours', 'days', 'weeks', 'months'];

/** Same band or one apart. unknown never agrees; not_applicable only matches itself. */
export function bandsAgree(a: string, b: string): boolean {
  if (a === 'not_applicable' || b === 'not_applicable') return a === b;
  const i = ORDER.indexOf(a);
  const j = ORDER.indexOf(b);
  return i >= 0 && j >= 0 && Math.abs(i - j) <= 1;
}

const emptiness = (list: unknown[]) => (list.length ? 'non-empty' : 'empty');

/** Rows for track 1 of each guide plus one row per key fact. */
export function compareGuides(expected: Guide, got: Guide, facts: Fact[], verdicts: FactVerdict[]): EvalRow[] {
  const slug = expected.meta.slug;
  const [e, g] = [expected.body.tracks[0], got.body.tracks[0]];
  const exact = (field: string, a: string, b: string) => ({ slug, field, expected: a, got: b, agree: a === b });
  const stages = ['own_account', 'limited', 'unlimited'] as const;
  return [
    exact('difficulty', e.difficulty, g.difficulty),
    ...stages.map((s) => {
      const [a, b] = [e.stages[s].band, g.stages[s].band];
      return { slug, field: `band_${s}`, expected: a, got: b, agree: bandsAgree(a, b) };
    }),
    exact('cost_to_unlimited', e.cost_to_unlimited, g.cost_to_unlimited),
    exact('traction_gate', emptiness(e.traction_gate), emptiness(g.traction_gate)),
    exact('customer_approval', emptiness(expected.body.customer_approval), emptiness(got.body.customer_approval)),
    ...facts.map((f, i) => {
      const v = verdicts[i] ?? { verdict: 'missing', sentence: '' };
      return { slug, field: `fact_${i + 1}`, expected: f.fact, got: v.verdict, agree: v.verdict === 'stated' }; // the matched sentence stays in eval/results
    }),
  ];
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Counts and medians over the runs that finished with a valid guide; null medians when none did. */
export function runSummary(apps: AppResult[]) {
  const ok = apps.filter((a) => a.ok);
  const med = (xs: number[]) => (xs.length ? median(xs) : null);
  return {
    apps: apps.length,
    valid: ok.length,
    tested: apps.reduce((n, a) => n + a.tested, 0),
    median_verified_share: med(ok.map((a) => (a.verified.m ? a.verified.n / a.verified.m : 0))),
    median_cost_usd: med(ok.map((a) => a.cost_usd)),
    median_seconds_to_guide: med(ok.map((a) => a.seconds_to_guide)),
  };
}

export type Check = { check: string; need: string; got: string; pass: boolean };

/** The pass rule of spec section 10, one row per threshold. Every row must pass. */
export function passTable(apps: AppResult[]): Check[] {
  const ok = apps.filter((a) => a.ok);
  const rows = ok.flatMap((a) => a.rows);
  const agreeing = (test: (field: string) => boolean) => rows.filter((r) => test(r.field) && r.agree).length;
  const verdicts = ok.flatMap((a) => a.facts.map((f) => f.verdict));
  const { valid, tested, median_verified_share: share, median_cost_usd: cost, median_seconds_to_guide: seconds } = runSummary(apps);
  const difficulty = agreeing((f) => f === 'difficulty');
  const bands = agreeing((f) => f.startsWith('band_'));
  const stated = verdicts.filter((v) => v === 'stated').length;
  const contradicted = verdicts.filter((v) => v === 'contradicted').length;
  const pct = (x: number | null) => (x === null ? 'none' : `${Math.round(x * 1000) / 10}%`);
  return [
    { check: 'Runs that finish with a valid guide', need: `${APPS} of ${APPS}`, got: `${valid} of ${APPS}`, pass: valid === APPS },
    { check: 'Tested levels in generated guides', need: '0', got: String(tested), pass: tested === 0 },
    { check: 'Difficulty exact', need: 'at least 10 of 13', got: `${difficulty} of ${APPS}`, pass: difficulty >= 10 },
    { check: 'Stage bands agree', need: 'at least 33 of 39', got: `${bands} of ${APPS * 3}`, pass: bands >= 33 },
    { check: 'Key facts stated', need: 'at least 46 of 65', got: `${stated} of ${APPS * 5}`, pass: stated >= 46 },
    { check: 'Key facts contradicted', need: 'at most 2', got: String(contradicted), pass: contradicted <= 2 },
    { check: 'Median verified share', need: 'at least 70%', got: pct(share), pass: share !== null && share >= 0.7 },
    { check: 'Median cost', need: 'at most 0.50 USD', got: cost === null ? 'none' : `${cost.toFixed(3)} USD`, pass: cost !== null && cost <= 0.5 },
    { check: 'Median time to guide on screen', need: `at most ${TARGET_SECONDS} s`, got: seconds === null ? 'none' : `${seconds.toFixed(1)} s`, pass: seconds !== null && seconds <= TARGET_SECONDS },
  ];
}
