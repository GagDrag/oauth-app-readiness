import { describe, expect, it } from 'vitest';
import { Report, type EvalRow, type EvalRun } from '../../shared/report';
import realReport from '../../data/report.json';
import batchResults from '../../data/batch/results.json';
import { readdirSync, readFileSync } from 'node:fs';
import { Guide, verifiedShare } from '../../shared/guide';
import { batchLine, draftLine, examples, REVERIFY, reverifyText } from './summary';
import { agentLine, cellOutcome, headline, history, isLive, LIVE_FILE, liveRun, runLine, summarize } from './summary';

const row = (slug: string, field: string, expected: string, got: string, agree: boolean, scored?: boolean): EvalRow =>
  scored === undefined ? { slug, field, expected, got, agree } : { slug, field, expected, got, agree, scored };
const base = { updated_on: '2026-12-08', hand_checks: [], field_notes: [] };
const run: EvalRun = {
  run_at: '2026-12-08T09:30:00.000Z',
  fake: false,
  apps: 13,
  valid: 12,
  tested: 0,
  median_verified_share: 0.734,
  median_cost_usd: 0.41,
  median_seconds_to_guide: 71.2,
  target_seconds: 90,
  spent_usd: 6.125,
  retries: 1,
  split_votes: 2,
  dropped_votes: 1,
  checks: [
    { check: 'Difficulty exact', need: 'at least 10 of 13', got: '11 of 13', pass: true },
    { check: 'Median cost', need: 'at most 0.50 USD', got: '0.410 USD', pass: true },
  ],
  passed: true,
};

describe('cellOutcome', () => {
  it('reads exact matches as agree, near matches as partial, misses as disagree', () => {
    expect(cellOutcome(row('a', 'band_limited', 'days', 'days', true))).toBe('agree');
    expect(cellOutcome(row('a', 'band_limited', 'days', 'weeks', true))).toBe('partial');
    expect(cellOutcome(row('a', 'band_limited', 'days', 'months', false))).toBe('disagree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'stated', true))).toBe('agree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'partial', false))).toBe('partial');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'missing', false))).toBe('disagree');
    expect(cellOutcome(row('a', 'fact_1', 'x', 'contradicted', false))).toBe('disagree');
  });

  it('reads a row marked scored: false as unscored', () => {
    expect(cellOutcome(row('a', 'band_limited', 'no expected value', 'days', false, false))).toBe('unscored');
  });

  it('reads a fact the judge never judged as not judged', () => {
    expect(cellOutcome(row('a', 'fact_1', 'x', 'not judged', false, false))).toBe('not_judged');
  });
});

describe('summarize', () => {
  const evals = [
    row('github', 'difficulty', 'self_serve', 'self_serve', true),
    row('github', 'band_limited', 'no expected value', 'days', false, false),
    row('slack', 'difficulty', 'self_serve', 'heavy_review', false),
    row('slack', 'band_limited', 'days', 'weeks', true),
    row('zoom', 'run', 'valid guide', 'timeout after 600 s', false),
    row('twitter', 'run', 'valid guide', 'not run: stopped by the spend cap', false),
    row('github', 'fact_1', 'a', 'stated', true),
    row('github', 'fact_2', 'b', 'partial', false),
    row('github', 'fact_3', 'c', 'missing', false),
    row('github', 'fact_4', 'd', 'contradicted', false),
    row('slack', 'fact_1', 'a', 'not judged', false, false),
    row('slack', 'judge', 'judge verdicts', 'judge failed: all 3 judge votes were malformed', false, false),
  ];
  const s = summarize(Report.parse({ ...base, evals }));

  it('counts each field without unscored rows, failed runs or judge rows', () => {
    expect(s.fields).toEqual([
      { field: 'difficulty', agree: 1, partial: 0, disagree: 1 },
      { field: 'band_limited', agree: 0, partial: 1, disagree: 0 },
      { field: 'fact_1', agree: 1, partial: 0, disagree: 0 },
      { field: 'fact_2', agree: 0, partial: 1, disagree: 0 },
      { field: 'fact_3', agree: 0, partial: 0, disagree: 1 },
      { field: 'fact_4', agree: 0, partial: 0, disagree: 1 },
    ]);
  });

  it('counts key facts stated, partial, missing, contradicted and not judged, per app and in total', () => {
    const zero = { stated: 0, partial: 0, missing: 0, contradicted: 0, not_judged: 0 };
    expect(s.facts.apps).toEqual([
      { slug: 'github', ...zero, stated: 1, partial: 1, missing: 1, contradicted: 1, judge: '' },
      { slug: 'slack', ...zero, not_judged: 1, judge: 'judge failed: all 3 judge votes were malformed' },
      { slug: 'zoom', ...zero, not_judged: 5, judge: 'no guide: timeout after 600 s' },
      { slug: 'twitter', ...zero, not_judged: 5, judge: 'not run: stopped by the spend cap' },
    ]);
    expect(s.facts.total).toEqual({ stated: 1, partial: 1, missing: 1, contradicted: 1, not_judged: 11 });
  });

  it('lists every app, and the reason for each failed run', () => {
    expect(s.apps).toEqual(['github', 'slack', 'zoom', 'twitter']);
    expect(s.failed).toEqual({ zoom: 'timeout after 600 s', twitter: 'not run: stopped by the spend cap' });
  });

  it('has no fields on a report with no eval rows', () => {
    expect(summarize(Report.parse({ ...base, evals: [] })).fields).toEqual([]);
  });
});

describe('headline', () => {
  it('takes the verdict from eval_run.passed and shows date, money spent, retries and split votes', () => {
    expect(headline(run)).toEqual({ verdict: 'Pass', fake: false, note: '', date: '2026-12-08', spent: '6.13 USD', retries: '1', splitVotes: '2', droppedVotes: '1' });
    expect(headline({ ...run, passed: false }).verdict).toBe('Fail');
  });

  it('carries the run note, such as "early round"', () => {
    expect(headline({ ...run, note: 'early round' }).note).toBe('early round');
  });

  it('flags a fake run', () => {
    expect(headline({ ...run, fake: true }).fake).toBe(true);
  });

  it('says No data for everything when there is no eval run', () => {
    expect(headline(undefined)).toEqual({ verdict: 'Not decided yet', fake: false, note: '', date: 'No data', spent: 'No data', retries: 'No data', splitVotes: 'No data', droppedVotes: 'No data' });
  });
});

describe('history', () => {
  const entry = (run_at: string, note: string, passed: boolean, spent_usd: number) => ({ run_at, source: 'x.json', note, checks: run.checks.map((c, i) => ({ ...c, pass: i === 0 })), passed, spent_usd });
  it('lists the runs before the latest, newest first, as date, note, verdict, checks passed and spend', () => {
    const runs = [entry('2026-12-06T12:00:00.000Z', 'early round; re-judge of x.json', false, 0.0203), entry('2026-12-06T12:00:00.000Z', 'early round', false, 3.102), entry('2026-12-06T08:00:00.000Z', '', false, 2.711)];
    expect(history(Report.parse({ ...base, evals: [], runs }))).toEqual([
      { agent: 'no', date: '2026-12-06', note: 'early round', verdict: 'Fail', checks: '1 of 2', spent: '3.10 USD', source: 'x.json' },
      { agent: 'no', date: '2026-12-06', note: '', verdict: 'Fail', checks: '1 of 2', spent: '2.71 USD', source: 'x.json' },
    ]);
  });
  it('is empty without runs', () => {
    expect(history(Report.parse({ ...base, evals: [] }))).toEqual([]);
  });
});

describe('the summary at the top of /report', () => {
  const entry = (file: string, run_at: string, pass: boolean[]) => ({
    run_at,
    source: `eval/results/${file}`,
    note: 'agent: named in eval/results/agents.json',
    checks: [
      { check: 'Key facts stated', need: 'at least 46 of 65', got: '22 of 65 stated; 20 partial', pass: pass[0] },
      { check: 'Median cost', need: 'at most 0.50 USD', got: '0.197 USD', pass: pass[1] },
      { check: 'Median time to guide on screen', need: 'at most 90 s', got: '39.4 s', pass: pass[2] },
    ],
    passed: pass.every(Boolean),
    spent_usd: 3,
  });
  // The newest file first is a candidate run that is not live, so the summary must skip it.
  const report = Report.parse({
    ...base,
    evals: [],
    runs: [
      entry('2026-12-07.json', '2026-12-07T09:00:00.000Z', [true, true, true]),
      entry(LIVE_FILE, '2026-12-07T08:00:00.000Z', [false, true, true]),
      entry('2026-12-06-3.json', '2026-12-06T23:23:18.407Z', [false, false, true]),
    ],
  });

  it('says of each run whether it measured the agent the site runs now, from eval/results/agents.json', () => {
    expect(report.runs!.map(isLive)).toEqual([false, true, false]);
    expect(agentLine(report.runs![1])).toBe('This run measured the agent the site runs now.');
    expect(agentLine(report.runs![0])).toMatch(/^This run did not measure the agent the site runs now/);
    expect(history(report).map((r) => r.agent)).toEqual(['yes', 'no']);
  });

  it('speaks of the newest run of the live agent, with every number read from its pass table', () => {
    expect(liveRun(report)!.source).toBe(`eval/results/${LIVE_FILE}`);
    expect(runLine(liveRun(report))).toBe(
      'Newest run of the live agent, 2026-12-07: 2 of 3 checks pass, cost and time to guide. 1 fail: key facts (22 of 65 stated, needs at least 46 of 65).',
    );
    expect(runLine(report.runs![0])).toContain('3 of 3 checks pass, key facts, cost and time to guide. None fails.');
    expect(runLine(undefined)).toBe('');
  });
});

describe('what checking the guides changed', () => {
  it('finds all three example corrections in the hand-check data, each with a before, an after and a source', () => {
    const ex = examples(Report.parse(realReport));
    expect(ex).toHaveLength(3);
    for (const c of ex) expect(c.outcome === 'corrected' && c.before !== c.after && c.source.startsWith('http')).toBe(true);
  });
  it('reads the batch line from the results file', () => {
    const line = batchLine({ spent_usd: 1.5, apps: [
      { outcome: 'written', cost_usd: 0.2, seconds: 40, claims: 10, confirmed: 8 },
      { outcome: 'written', cost_usd: 0.4, seconds: 60, claims: 10, confirmed: 2 },
      { outcome: 'failed', cost_usd: 0.9, seconds: 99, claims: 0, confirmed: 0 },
    ] });
    expect(line).toBe('The batch of agent drafts: 2 of 3 written, 1.50 USD in all, a median of 0.30 USD and 50.0 s per guide.');
    expect(batchLine(batchResults)).toMatch(/^The batch of agent drafts: \d+ of 87 written/);
  });
  it('counts the drafts as the library holds them: today 1,437 of 2,218 confirmed and 16 under half, read from the draft files', () => {
    const dir = 'data/batch/guides';
    const rows = readdirSync(dir).map((f) => {
      const g = Guide.parse(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
      return { badge: g.meta.badge, verified: verifiedShare(g) };
    });
    expect(draftLine(rows)).toBe('The 87 agent drafts in the library: the verifier confirmed 1,437 of their 2,218 claims with a web source (64.8%), and 16 have under half their claims confirmed.');
    expect(draftLine([{ badge: 'hand_checked', verified: { n: 1, m: 9 } }])).toBe('');
    // The typed re-verify figures agree with the drafts as they are now.
    expect(REVERIFY.after).toBe(rows.reduce((s, r) => s + r.verified.n, 0));
    expect(REVERIFY.of).toBe(rows.reduce((s, r) => s + r.verified.m, 0));
    expect(reverifyText()).toContain('re-checked all 320 claims: 92 confirmed, 50 downgraded, 2 disputed, 176 still could not be re-checked. The drafts went from 1,345 to 1,437 confirmed of 2,218');
  });
});
