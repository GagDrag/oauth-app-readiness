// Eval harness (spec section 10): runs the live agent on the hand-checked apps and writes eval/results/<date>.json.
// npx tsx --env-file=.dev.vars eval/run.ts [--apps a,b] [--max-usd 6] [--fake]
// --fake uses each hand-checked guide as the generated one and marks every key fact stated: no API calls, no cost.
import Anthropic from '@anthropic-ai/sdk';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import * as z from 'zod';
import { Guide } from '../shared/guide';
import { passTable } from './compare';
import { type Case, type Judge, type RunOne, runApps } from './harness';
import { makeJudge } from './judge';

const HAND_CHECKED = ['github', 'notion', 'linear', 'shopify', 'xero', 'slack', 'hubspot', 'zoom', 'jira', 'gmail', 'instagram', 'linkedin', 'twitter'];
const Facts = z.array(z.strictObject({ fact: z.string().min(1), why_it_matters: z.string(), source: z.string() })).length(5);

const { values } = parseArgs({
  options: { apps: { type: 'string' }, 'max-usd': { type: 'string', default: '6' }, fake: { type: 'boolean', default: false } },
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

let runOne: RunOne;
let judge: Judge;
if (values.fake) {
  const expected = new Map(cases.flatMap((c) => ('expected' in c ? [[c.slug, c.expected] as const] : [])));
  runOne = async (slug, sink) => {
    const guide = expected.get(slug)!;
    await sink({ type: 'guide', guide });
    return guide;
  };
  judge = async (_, facts) => ({ verdicts: facts.map((f) => ({ verdict: 'stated', sentence: f.fact })), cost_usd: 0 });
} else {
  const { runGuide } = await import('../agent/run');
  const anthropic = new Anthropic();
  const deps = { anthropic, fetch, now: Date.now, log: (m: string, d?: unknown) => console.error(`log: ${m}`, d === undefined ? '' : JSON.stringify(d)) };
  runOne = (query, sink) => runGuide(query, sink, deps);
  judge = makeJudge(anthropic);
}

const runAt = new Date().toISOString();
const out = await runApps(cases, { maxUsd, runOne, judge, now: Date.now, log: (m) => console.error(m) });
const pass = passTable(out.apps);

mkdirSync('eval/results', { recursive: true });
const base = `eval/results/${runAt.slice(0, 10)}${values.fake ? '-fake' : ''}`;
let file = `${base}.json`;
for (let n = 2; existsSync(file); n++) file = `${base}-${n}.json`;
writeFileSync(file, JSON.stringify({ run_at: runAt, fake: values.fake, max_usd: maxUsd, spent_usd: out.spent_usd, stopped: out.stopped, pass, apps: out.apps }, null, 2) + '\n');

console.log('| App | Valid | Attempts | Agree | Facts stated | Seconds to guide | Cost (USD) | Error |');
console.log('|---|---|---|---|---|---|---|---|');
for (const a of out.apps) {
  const stated = a.facts.filter((f) => f.verdict === 'stated').length;
  console.log(`| ${a.slug} | ${a.ok ? 'yes' : 'no'} | ${a.attempts} | ${a.rows.filter((r) => r.agree).length} of ${a.rows.length} | ${stated} of ${a.facts.length} | ${a.seconds_to_guide.toFixed(1)} | ${a.cost_usd.toFixed(3)} | ${a.error} |`);
}
console.log('\n| Check | Need | Got | Pass |\n|---|---|---|---|');
for (const c of pass) console.log(`| ${c.check} | ${c.need} | ${c.got} | ${c.pass ? 'yes' : 'no'} |`);
console.log(`\n${pass.every((c) => c.pass) ? 'PASS' : 'FAIL'}. Spent ${out.spent_usd.toFixed(3)} USD of ${maxUsd}. ${out.stopped}\nWrote ${file}`);
