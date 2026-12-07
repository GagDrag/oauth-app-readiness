import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Guide } from '../shared/guide';
import { type AppResult, bandsAgree, compareGuides, coversHandChecked, type FactVerdict, HAND_CHECKED, passTable, retried, runSummary } from './compare';

const github = Guide.parse(JSON.parse(readFileSync('data/guides/github.json', 'utf8')));
const clone = (): Guide => structuredClone(github);
const facts = [1, 2, 3, 4, 5].map((i) => ({ fact: `fact ${i}`, why_it_matters: '', source: 'https://example.com' }));
const allStated = facts.map(() => ({ verdict: 'stated' as const, quotes: ['s'] }));
const row = (rows: ReturnType<typeof compareGuides>, field: string) => rows.find((r) => r.field === field)!;

describe('bandsAgree', () => {
  it('agrees on the same band or one apart', () => {
    expect(bandsAgree('days', 'days')).toBe(true);
    expect(bandsAgree('days', 'weeks')).toBe(true);
    expect(bandsAgree('minutes', 'hours')).toBe(true);
  });
  it('disagrees two apart', () => {
    expect(bandsAgree('days', 'months')).toBe(false);
    expect(bandsAgree('minutes', 'days')).toBe(false);
  });
  it('disagrees whenever either side is unknown', () => {
    expect(bandsAgree('unknown', 'unknown')).toBe(false);
    expect(bandsAgree('days', 'unknown')).toBe(false);
  });
  it('matches not_applicable only with itself', () => {
    expect(bandsAgree('not_applicable', 'not_applicable')).toBe(true);
    expect(bandsAgree('not_applicable', 'minutes')).toBe(false);
    expect(bandsAgree('minutes', 'not_applicable')).toBe(false);
  });
});

describe('compareGuides', () => {
  it('gives 12 rows that all agree when the guides are the same', () => {
    const rows = compareGuides(github, github, facts, allStated);
    expect(rows.map((r) => r.field)).toEqual([
      'difficulty', 'band_own_account', 'band_limited', 'band_unlimited', 'cost_to_unlimited', 'traction_gate', 'customer_approval',
      'fact_1', 'fact_2', 'fact_3', 'fact_4', 'fact_5',
    ]);
    expect(rows.every((r) => r.agree && r.slug === 'github')).toBe(true);
  });

  it('wants difficulty exact', () => {
    const got = clone();
    got.body.tracks[0].difficulty = github.body.tracks[0].difficulty === 'self_serve' ? 'review_for_public_use' : 'self_serve';
    expect(row(compareGuides(github, got, facts, allStated), 'difficulty').agree).toBe(false);
  });

  it('wants cost_to_unlimited exact', () => {
    const got = clone();
    got.body.tracks[0].cost_to_unlimited = github.body.tracks[0].cost_to_unlimited === 'paid' ? 'none' : 'paid';
    expect(row(compareGuides(github, got, facts, allStated), 'cost_to_unlimited').agree).toBe(false);
  });

  it('compares traction_gate and customer_approval as both empty or both not', () => {
    const exp = clone();
    const got = clone();
    const c = github.body.summary;
    exp.body.tracks[0].traction_gate = [];
    got.body.tracks[0].traction_gate = [c];
    exp.body.customer_approval = [c];
    got.body.customer_approval = [c, c];
    const rows = compareGuides(exp, got, facts, allStated);
    expect(row(rows, 'traction_gate').agree).toBe(false);
    expect(row(rows, 'customer_approval').agree).toBe(true);
  });

  it('uses track 1 only', () => {
    const got = clone();
    got.body.tracks.push({ ...got.body.tracks[0], difficulty: 'partner_gated' });
    expect(row(compareGuides(github, got, facts, allStated), 'difficulty').agree).toBe(true);
  });

  it('leaves a band out of the score when the hand-checked guide has no expected value', () => {
    const exp = clone();
    exp.body.tracks[0].stages.unlimited.band = 'unknown';
    const r = row(compareGuides(exp, github, facts, allStated), 'band_unlimited');
    expect(r).toMatchObject({ expected: 'no expected value', got: github.body.tracks[0].stages.unlimited.band, agree: false, scored: false });
  });

  it('still scores an unknown band in the generated guide as a disagreement', () => {
    const got = clone();
    got.body.tracks[0].stages.unlimited.band = 'unknown';
    const r = row(compareGuides(github, got, facts, allStated), 'band_unlimited');
    expect(r.agree).toBe(false);
    expect(r.scored).toBeUndefined();
  });

  it('counts a fact as agreeing only when stated', () => {
    const v: FactVerdict[] = [...allStated];
    v[1] = { verdict: 'missing', quotes: [] };
    v[2] = { verdict: 'contradicted', quotes: ['the opposite'] };
    const rows = compareGuides(github, github, facts, v);
    expect([1, 2, 3].map((i) => row(rows, `fact_${i}`).agree)).toEqual([true, false, false]);
    expect([1, 2, 3].map((i) => row(rows, `fact_${i}`).got)).toEqual(['stated', 'missing', 'contradicted']);
  });

  it('counts a partial fact as not agreeing', () => {
    const v: FactVerdict[] = [...allStated];
    v[0] = { verdict: 'partial', quotes: ['s'] };
    expect(row(compareGuides(github, github, facts, v), 'fact_1')).toMatchObject({ got: 'partial', agree: false });
  });

  it('marks facts the judge never judged as not judged and leaves them out of the score', () => {
    const rows = compareGuides(github, github, facts, []);
    expect(rows.filter((r) => r.field.startsWith('fact_')).every((r) => r.got === 'not judged' && !r.agree && r.scored === false)).toBe(true);
  });
});

// A run that sits exactly on every threshold of spec section 10.
function onThreshold(): AppResult[] {
  return Array.from({ length: 13 }, (_, i) => {
    const rows = [
      { field: 'difficulty', agree: i < 10 },
      ...['band_own_account', 'band_limited', 'band_unlimited'].map((field, b) => ({ field, agree: i * 3 + b < 33 })),
    ].map((r) => ({ slug: HAND_CHECKED[i], expected: '', got: '', ...r }));
    // 65 facts: 46 stated, 2 contradicted, 17 missing.
    const verdicts = Array.from({ length: 5 }, (_, j) => {
      const k = i * 5 + j;
      return { verdict: k < 46 ? 'stated' : k < 48 ? 'contradicted' : 'missing', quotes: [] as string[] } as const;
    });
    return {
      slug: HAND_CHECKED[i], ok: true, error: '', attempts: 1, tested: 0, split_votes: i === 0 ? 2 : 0, dropped_votes: i === 1 ? 1 : 0,
      seconds_to_guide: i < 7 ? 90 : 400, cost_usd: i < 7 ? 0.5 : 0.9,
      verified: i < 7 ? { n: 7, m: 10 } : { n: 1, m: 10 },
      rows, facts: verdicts,
    };
  });
}

describe('runSummary', () => {
  it('gives the counts and medians of a run', () => {
    expect(runSummary(onThreshold())).toEqual({
      apps: 13, valid: 13, tested: 0, split_votes: 2, dropped_votes: 1, median_verified_share: 0.7, median_cost_usd: 0.5, median_seconds_to_guide: 90,
    });
  });
  it('gives null medians when no run finished', () => {
    const s = runSummary(onThreshold().map((a) => ({ ...a, ok: false })));
    expect(s).toMatchObject({ valid: 0, median_verified_share: null, median_cost_usd: null, median_seconds_to_guide: null });
  });
});

describe('passTable', () => {
  const failing = (apps: AppResult[]) => passTable(apps).filter((c) => !c.pass).map((c) => c.check);

  it('passes a run exactly on every threshold', () => {
    const t = passTable(onThreshold());
    expect(t.filter((c) => !c.pass)).toEqual([]);
    expect(t).toHaveLength(9);
  });

  it('fails when one run does not finish with a valid guide', () => {
    const apps = onThreshold();
    apps[12] = { ...apps[12], ok: false };
    expect(failing(apps)).toContain('Runs that finish with a valid guide');
  });

  it('fails with fewer than 13 apps', () => {
    expect(failing(onThreshold().slice(0, 12))).toContain('Runs that finish with a valid guide');
  });

  it('fails when one app stands in for all 13', () => {
    const apps = onThreshold().map((a) => ({ ...a, slug: 'github', rows: a.rows.map((r) => ({ ...r, slug: 'github' })) }));
    expect(failing(apps)).toContain('Runs that finish with a valid guide');
    expect(coversHandChecked(apps)).toBe(false);
  });

  it('fails a 14-app run with one app failed', () => {
    const apps = onThreshold();
    apps.push({ ...apps[0], ok: false });
    expect(failing(apps)).toContain('Runs that finish with a valid guide');
    expect(coversHandChecked(apps)).toBe(false);
  });

  it('says a full run covers the 13 hand-checked apps', () => {
    expect(coversHandChecked(onThreshold())).toBe(true);
  });

  it('fails on a single tested level', () => {
    const apps = onThreshold();
    apps[0].tested = 1;
    expect(failing(apps)).toEqual(['Tested levels in generated guides']);
  });

  it('fails at 9 of 13 difficulty', () => {
    const apps = onThreshold();
    apps[0].rows[0].agree = false;
    expect(failing(apps)).toEqual(['Difficulty exact']);
  });

  it('fails at 32 of 39 bands', () => {
    const apps = onThreshold();
    apps[0].rows[1].agree = false;
    expect(failing(apps)).toEqual(['Stage bands agree']);
  });

  it('holds unscored bands out and still allows 6 misses', () => {
    const apps = onThreshold();
    // app 12, band_unlimited (index 38) disagrees in onThreshold: make it unscored, then 33 of 38 agree.
    apps[12].rows[3] = { ...apps[12].rows[3], expected: 'no expected value', scored: false };
    expect(passTable(apps).find((c) => c.check === 'Stage bands agree')).toMatchObject({ need: 'at least 32 of 38', got: '33 of 38', pass: true });
    apps[0].rows[1].agree = false;
    expect(failing(apps)).toEqual([]);
    apps[0].rows[2].agree = false;
    expect(failing(apps)).toEqual(['Stage bands agree']);
  });

  it('fails at 45 of 65 facts stated', () => {
    const apps = onThreshold();
    apps[0].facts[0] = { verdict: 'missing', quotes: [] };
    expect(failing(apps)).toEqual(['Key facts stated']);
  });

  it('counts partial facts as not stated, and says so', () => {
    const apps = onThreshold();
    apps[0].facts[0] = { verdict: 'partial', quotes: [] };
    expect(failing(apps)).toEqual(['Key facts stated']);
    expect(passTable(apps).find((c) => c.check === 'Key facts stated')).toMatchObject({ need: 'at least 46 of 65', got: '45 of 65 stated; 1 partial, 17 missing, 2 contradicted, 0 not judged' });
  });

  it('shows facts the judge never judged instead of counting them as missing', () => {
    const apps = onThreshold();
    apps[12] = { ...apps[12], facts: [], rows: [...apps[12].rows, ...facts.map((f, i) => ({ slug: apps[12].slug, field: `fact_${i + 1}`, expected: f.fact, got: 'not judged', agree: false, scored: false }))] };
    expect(passTable(apps).find((c) => c.check === 'Key facts stated')).toMatchObject({ got: '46 of 65 stated; 0 partial, 12 missing, 2 contradicted, 5 not judged (5 judge failed)', pass: true });
  });

  it("counts a failed app's facts as not judged, no guide, so the five parts add up to 65", () => {
    const apps = onThreshold();
    apps[12] = { ...apps[12], ok: false };
    expect(passTable(apps).find((c) => c.check === 'Key facts stated')).toMatchObject({ got: '46 of 65 stated; 0 partial, 12 missing, 2 contradicted, 5 not judged (5 no guide)' });
  });

  it('fails at 3 contradicted', () => {
    const apps = onThreshold();
    apps[12].facts[4] = { verdict: 'contradicted', quotes: [] };
    expect(failing(apps)).toEqual(['Key facts contradicted']);
  });

  it('fails when the median verified share drops below 70%', () => {
    const apps = onThreshold();
    apps[6].verified = { n: 6, m: 10 };
    expect(failing(apps)).toEqual(['Median verified share']);
  });

  it('fails when the median cost passes 0.50 USD', () => {
    const apps = onThreshold();
    apps[6].cost_usd = 0.51;
    expect(failing(apps)).toEqual(['Median cost']);
  });

  it('fails when the median time passes the target', () => {
    const apps = onThreshold();
    apps[6].seconds_to_guide = 91;
    expect(failing(apps)).toEqual(['Median time to guide on screen']);
  });
});

describe('retried (T27)', () => {
  const app = (research?: AppResult['research']) => ({ research }) as AppResult;
  it('is true only when the attempt that counts, the last, ran the research retry', () => {
    expect(retried(app(undefined))).toBe(false); // a result file from before T27
    expect(retried(app([{ restarted: false }]))).toBe(false);
    expect(retried(app([{ restarted: true, sources: { quote_on_fetched_page: 9 } }]))).toBe(true);
    expect(retried(app([{ restarted: true }, { restarted: false }]))).toBe(false); // a harness retry whose agent run needed no research retry
  });
});
