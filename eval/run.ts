// Eval harness (spec section 10): runs the live agent on the hand-checked apps and writes eval/results/<date>.json after each app.
// npx tsx --env-file=.dev.vars eval/run.ts [--apps a,b] [--max-usd 6] [--fake] [--note 'early round']
// npx tsx --env-file=.dev.vars eval/run.ts --rejudge eval/results/<file>.json [--max-usd 0.3] [--fake] [--out <path>]
// --judge-model <id> sets the judge model (default MODELS.judge in agent/config.ts; an unpriced model is refused at startup); --out writes the re-judge elsewhere, e.g. eval/stability/, which the report never reads.
// --fake uses each hand-checked guide as the generated one and marks every key fact stated: no API calls, no cost.
// Each generated guide is saved to eval/results/<file>-guides/<slug>.json. --rejudge judges those saved guides against the key facts
// again, without running the agent, and writes eval/results/<file>-rejudge.json, which names the run it re-judges.
import Anthropic from '@anthropic-ai/sdk';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import * as z from 'zod';
import { MODELS } from '../agent/config';
import { Guide } from '../shared/guide';
import { type AppResult, HAND_CHECKED, passTable, retried } from './compare';
import { type Case, type Judge, type RunOne, rejudgeApps, runApps } from './harness';
import type { Result } from './history';
import { makeJudge } from './judge';

const Facts = z.array(z.strictObject({ fact: z.string().min(1), why_it_matters: z.string(), source: z.string() })).length(5);

const { values } = parseArgs({
  options: { apps: { type: 'string' }, 'max-usd': { type: 'string', default: '6' }, fake: { type: 'boolean', default: false }, rejudge: { type: 'string' }, note: { type: 'string' }, 'judge-model': { type: 'string', default: MODELS.judge }, out: { type: 'string' } },
});
const slugs = values.apps ? values.apps.split(',').map((s) => s.trim()).filter(Boolean) : HAND_CHECKED;
const maxUsd = Number(values['max-usd']);
if (!(maxUsd > 0)) {
  console.error('--max-usd must be a positive number of US dollars.');
  process.exit(1);
}

const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
function load(slug: string): Case {
  const [guidePath, factsPath] = [`data/guides/${slug}.json`, `eval/facts/${slug}.json`];
  if (!existsSync(guidePath)) return { slug, error: `no hand-checked guide at ${guidePath}` };
  if (!existsSync(factsPath)) return { slug, error: `no key facts at ${factsPath}` };
  const facts = Facts.safeParse(json(factsPath));
  if (!facts.success) return { slug, error: `${factsPath} is not 5 key facts: ${facts.error.issues[0]?.message}` };
  return { slug, expected: Guide.parse(json(guidePath)), facts: facts.data };
}
const cases = slugs.map(load);

// Per app, one entry per agent attempt (T27): whether the research retry ran, and its "research sources" tally from the agent's log.
const research = new Map<string, NonNullable<AppResult['research']>>();
let attemptNow: NonNullable<AppResult['research']>[number] | undefined;
const withResearch = (apps: AppResult[]) => apps.map((a) => (research.has(a.slug) ? { ...a, research: research.get(a.slug) } : a));

let runOne: RunOne;
let judge: Judge;
if (values.fake) {
  const expected = new Map(cases.flatMap((c) => ('expected' in c ? [[c.slug, c.expected] as const] : [])));
  // shortcut: a hand-checked guide with tested claims fails Guide once marked agent_generated; strip them here if T14 adds any.
  runOne = async (slug, sink) => {
    const guide = structuredClone(expected.get(slug)!);
    guide.meta.badge = 'agent_generated';
    await sink({ type: 'guide', guide });
    return guide;
  };
  judge = async (_, facts) => ({ verdicts: facts.map((f) => ({ verdict: 'stated', quotes: [f.fact] })), cost_usd: 0, split_votes: 0, dropped_votes: 0 });
} else {
  const { runGuide } = await import('../agent/run');
  const anthropic = new Anthropic();
  const deps = { anthropic, fetch, now: Date.now, log: (m: string, d?: unknown) => {
      if (m === 'research sources' && attemptNow) attemptNow.sources = d as Record<string, number>;
      console.error(`log: ${m}`, d === undefined ? '' : JSON.stringify(d));
    },
  };
  runOne = (query, sink) => runGuide(query, sink, deps);
  judge = makeJudge(anthropic, (m) => console.error(m), values['judge-model']);
}

mkdirSync('eval/results', { recursive: true });
const freeName = (base: string) => {
  let file = `${base}.json`;
  for (let n = 2; existsSync(file); n++) file = `${base}-${n}.json`;
  return file;
};
const guidesDir = (resultFile: string) => resultFile.replace(/\.json$/, '-guides');
const write = (path: string, data: unknown) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const count = (a: AppResult, verdict: string) => a.facts.filter((f) => f.verdict === verdict).length;
function print(apps: AppResult[], spentLine: string, file: string) {
  const pass = passTable(apps);
  console.log('| App | Valid | Attempts | Research retry | Agree | Stated | Partial | Missing | Contradicted | Seconds to guide | Cost (USD) | Error |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const a of apps) {
    const facts = ['stated', 'partial', 'missing', 'contradicted'].map((v) => (a.ok && !a.facts.length ? 'not judged' : count(a, v))).join(' | ');
    const retry = a.research?.map((r) => (r.restarted ? 'ran' : 'no')).join(', ') ?? '-';
    console.log(`| ${a.slug} | ${a.ok ? 'yes' : 'no'} | ${a.attempts} | ${retry} | ${a.rows.filter((r) => r.agree).length} of ${a.rows.length} | ${facts} | ${a.seconds_to_guide.toFixed(1)} | ${a.cost_usd.toFixed(3)} | ${a.error} |`);
  }
  console.log('\n| Check | Need | Got | Pass |\n|---|---|---|---|');
  for (const c of pass) console.log(`| ${c.check} | ${c.need} | ${c.got} | ${c.pass ? 'yes' : 'no'} |`);
  // T27: the apps whose guide came from the research retry, scored apart; the others re-measure main's first attempt.
  const groups = [['Research retry ran', apps.filter(retried)], ['First attempt only', apps.filter((a) => !retried(a))]] as const;
  console.log(`\n| Check | ${groups.map(([g, as]) => `${g} (${as.map((a) => a.slug).join(', ') || 'none'})`).join(' | ')} |\n|---|---|---|`);
  const tables = groups.map(([, as]) => passTable(as));
  pass.forEach((c, i) => console.log(`| ${c.check} | ${tables.map((t) => t[i].got).join(' | ')} |`));
  console.log(`\n${pass.every((c) => c.pass) ? 'PASS' : 'FAIL'}. ${spentLine}\nWrote ${file}`);
}

if (values.rejudge) {
  const source = values.rejudge.replace(/\\/g, '/');
  const src = json(source) as Result;
  if (src.finished === false) {
    console.error(`${source} is not a finished run.`);
    process.exit(1);
  }
  const fake = src.fake || values.fake;
  const dir = guidesDir(src.rejudge_of ?? source); // a re-judge of a re-judge reads the guides of the original run
  const saved = new Map(
    src.apps.filter((a) => a.ok).map((a) => {
      const c = load(a.slug);
      if ('error' in c) throw new Error(`${a.slug}: ${c.error}`);
      return [a.slug, { guide: Guide.parse(json(`${dir}/${a.slug}.json`)), facts: c.facts, expected: c.expected }] as const;
    }),
  );
  const file = values.out ?? freeName(`${source.replace(/\.json$/, '')}-rejudge${fake && !src.fake ? '-fake' : ''}`);
  if (values.out) mkdirSync(values.out.replace(/\/[^/]*$/, ''), { recursive: true });
  const out = await rejudgeApps(src.apps, (slug) => saved.get(slug)!, { maxUsd, judge, log: (m) => console.error(m) });
  write(file, {
    run_at: src.run_at,
    ...((values.note ?? src.note) ? { note: values.note ?? src.note } : {}), // the report adds "re-judge of <run>"
    rejudge_of: src.rejudge_of ?? source,
    judged_at: new Date().toISOString(),
    judge_model: fake ? 'fake' : values['judge-model'],
    fake,
    finished: !out.stopped,
    max_usd: src.max_usd,
    spent_usd: src.spent_usd, // the run's own spend; the re-judge is rejudge_usd
    rejudge_usd: out.spent_usd,
    retries: src.retries,
    stopped: out.stopped,
    pass: passTable(out.apps),
    apps: out.apps,
  });
  print(out.apps, `Re-judged ${source}: spent ${out.spent_usd.toFixed(4)} USD of ${maxUsd}. ${out.stopped}`, file);
} else {
  const runAt = new Date().toISOString();
  const file = freeName(`eval/results/${runAt.slice(0, 10)}${values.fake ? '-fake' : ''}`);
  const save = (apps: AppResult[], spent_usd: number, retries: number, stopped: string, finished: boolean) =>
    write(file, { run_at: runAt, requested: slugs, ...(values.note ? { note: values.note } : {}), judge_model: values.fake ? 'fake' : values['judge-model'], fake: values.fake, finished, max_usd: maxUsd, spent_usd, retries, stopped, pass: passTable(apps), apps: withResearch(apps) });
  // Every returned guide is kept next to the result file, for reading disagreements and for --rejudge; a retry overwrites a failed attempt's guide.
  const live = runOne;
  const keep: RunOne = async (slug, sink) => {
    const attempt: NonNullable<AppResult['research']>[number] = { restarted: false };
    attemptNow = attempt;
    research.set(slug, [...(research.get(slug) ?? []), attempt]);
    const guide = await live(slug, (e) => {
      if (e.type === 'restart') attempt.restarted = true;
      return sink(e);
    }).finally(() => console.error(`${slug} research: retry ${attempt.restarted ? 'ran' : 'not needed'}`, attempt.sources ? JSON.stringify(attempt.sources) : ''));
    mkdirSync(guidesDir(file), { recursive: true });
    write(`${guidesDir(file)}/${slug}.json`, guide);
    return guide;
  };

  // Saved after every app, so a crash or Ctrl-C keeps the runs and the spend so far.
  const out = await runApps(cases, { maxUsd, runOne: keep, judge, now: Date.now, log: (m) => console.error(m), onApp: (apps, spent, retries) => save(apps, spent, retries, '', false) });
  save(out.apps, out.spent_usd, out.retries, out.stopped, true);
  print(withResearch(out.apps), `Spent ${out.spent_usd.toFixed(3)} USD of ${maxUsd}. Retries: ${out.retries}. ${out.stopped}`, file);
}
