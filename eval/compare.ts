// Field-by-field comparison of a generated guide with its hand-checked guide, and the pass rule (spec section 10).
import { type Guide } from '../shared/guide';
import type { EvalRow } from '../shared/report';

export type Fact = { fact: string; why_it_matters: string; source: string };
// partial: a compound fact the guide states only part of. It counts as not stated in the pass rule.
export const VERDICTS = ['stated', 'partial', 'missing', 'contradicted'] as const;
export type FactVerdict = { verdict: (typeof VERDICTS)[number]; quotes: string[] }; // result files before T16 round 4 hold one "sentence" instead

/** One app in an eval run, as stored in eval/results/<date>.json. */
export type AppResult = {
  slug: string;
  ok: boolean; // finished with a valid guide
  error: string;
  attempts: number;
  split_votes: number; // facts whose valid judge votes had no majority (a three-way split, or 1 to 1 of two votes)
  dropped_votes: number; // judge votes dropped as malformed or failed, over every judge call for this app
  tested: number; // claims at level tested in the generated guide
  seconds_to_guide: number;
  cost_usd: number;
  verified: { n: number; m: number };
  rows: EvalRow[];
  facts: FactVerdict[]; // empty when the judge failed: those facts are "not judged", never counted as missing
  // One per agent attempt, oldest first: did the research restart (the quotes retry ran), and the retry's "research sources" tally. Absent before T27.
  research?: { restarted: boolean; sources?: Record<string, number> }[];
};

/** The app's last attempt ran the research retry (T27): its numbers measure the quotes path, not main's first attempt. */
export const retried = (a: AppResult) => !!a.research?.at(-1)?.restarted;

// Latency target from docs/measurements/t00.md (90 s, master ruling 2026-12-06).
export const TARGET_SECONDS = 90;
export const HAND_CHECKED = ['github', 'notion', 'linear', 'shopify', 'xero', 'slack', 'hubspot', 'zoom', 'jira', 'gmail', 'instagram', 'linkedin', 'twitter'];
export const APPS = HAND_CHECKED.length;
// Bands that may disagree; the band criterion is "agree on at least scored minus 6" (39 scored needs 33).
const BAND_MISSES = 6;

/** True when the run holds each of the 13 hand-checked apps exactly once, whether or not it finished. */
export function holdsEachOnce(apps: { slug: string }[]): boolean {
  const slugs = apps.map((a) => a.slug);
  return apps.length === APPS && new Set(slugs).size === APPS && HAND_CHECKED.every((s) => slugs.includes(s));
}

/** True when the run holds each of the 13 hand-checked apps exactly once and every one finished with a valid guide. */
export function coversHandChecked(apps: { slug: string; ok: boolean }[]): boolean {
  return holdsEachOnce(apps) && apps.every((a) => a.ok);
}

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
      if (a === 'unknown') return { slug, field: `band_${s}`, expected: 'no expected value', got: b, agree: false, scored: false };
      return { slug, field: `band_${s}`, expected: a, got: b, agree: bandsAgree(a, b) };
    }),
    exact('cost_to_unlimited', e.cost_to_unlimited, g.cost_to_unlimited),
    exact('traction_gate', emptiness(e.traction_gate), emptiness(g.traction_gate)),
    exact('customer_approval', emptiness(expected.body.customer_approval), emptiness(got.body.customer_approval)),
    ...factRows(slug, facts, verdicts),
  ];
}

/** One row per key fact; with no verdict (the judge failed) the fact is "not judged" and left out of the score. */
export function factRows(slug: string, facts: Fact[], verdicts: FactVerdict[]): EvalRow[] {
  return facts.map((f, i) => {
    const field = `fact_${i + 1}`;
    const v = verdicts[i];
    if (!v) return { slug, field, expected: f.fact, got: 'not judged', agree: false, scored: false };
    return { slug, field, expected: f.fact, got: v.verdict, agree: v.verdict === 'stated' }; // the quotes stay in eval/results
  });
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
    split_votes: apps.reduce((n, a) => n + a.split_votes, 0),
    dropped_votes: apps.reduce((n, a) => n + (a.dropped_votes ?? 0), 0), // result files before T16 round 2 lack it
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
  // Rows of failed apps are absent and count as misses; only rows marked scored: false leave the count.
  const scoredBands = APPS * 3 - rows.filter((r) => r.field.startsWith('band_') && r.scored === false).length;
  const verdicts = ok.flatMap((a) => a.facts.map((f) => f.verdict));
  const { tested, median_verified_share: share, median_cost_usd: cost, median_seconds_to_guide: seconds } = runSummary(apps);
  const difficulty = agreeing((f) => f === 'difficulty');
  const bands = agreeing((f) => f.startsWith('band_'));
  const stated = verdicts.filter((v) => v === 'stated').length;
  const contradicted = verdicts.filter((v) => v === 'contradicted').length;
  const partial = verdicts.filter((v) => v === 'partial').length;
  const missing = verdicts.filter((v) => v === 'missing').length;
  // Facts of an app with no valid guide, or no app at all, are not judged either, so the five parts always add up to 65.
  const notJudged = Math.max(0, APPS * 5 - stated - partial - missing - contradicted);
  const judgeFailed = rows.filter((r) => r.field.startsWith('fact_') && r.got === 'not judged').length;
  const why = [notJudged - judgeFailed && `${notJudged - judgeFailed} no guide`, judgeFailed && `${judgeFailed} judge failed`].filter(Boolean).join(', ');
  const factsGot = `${stated} of ${APPS * 5} stated; ${partial} partial, ${missing} missing, ${contradicted} contradicted, ${notJudged} not judged${why ? ` (${why})` : ''}`;
  const pct = (x: number | null) => (x === null ? 'none' : `${Math.round(x * 1000) / 10}%`);
  return [
    {
      check: 'Runs that finish with a valid guide',
      need: `${APPS} of ${APPS}, each hand-checked app once`,
      got: `${HAND_CHECKED.filter((s) => ok.some((a) => a.slug === s)).length} of ${APPS}${apps.length === APPS ? '' : `, the run holds ${apps.length} runs`}`,
      pass: coversHandChecked(apps),
    },
    { check: 'Tested levels in generated guides', need: '0', got: String(tested), pass: tested === 0 },
    { check: 'Difficulty exact', need: 'at least 10 of 13', got: `${difficulty} of ${APPS}`, pass: difficulty >= 10 },
    { check: 'Stage bands agree', need: `at least ${scoredBands - BAND_MISSES} of ${scoredBands}`, got: `${bands} of ${scoredBands}`, pass: bands >= scoredBands - BAND_MISSES },
    { check: 'Key facts stated', need: 'at least 46 of 65', got: factsGot, pass: stated >= 46 },
    { check: 'Key facts contradicted', need: 'at most 2', got: String(contradicted), pass: contradicted <= 2 },
    { check: 'Median verified share', need: 'at least 70%', got: pct(share), pass: share !== null && share >= 0.7 },
    { check: 'Median cost', need: 'at most 0.50 USD', got: cost === null ? 'none' : `${cost.toFixed(3)} USD`, pass: cost !== null && cost <= 0.5 },
    { check: 'Median time to guide on screen', need: `at most ${TARGET_SECONDS} s`, got: seconds === null ? 'none' : `${seconds.toFixed(1)} s`, pass: seconds !== null && seconds <= TARGET_SECONDS },
  ];
}
