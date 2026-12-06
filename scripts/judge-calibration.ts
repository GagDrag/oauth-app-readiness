// Calibration of the key-fact judge (T16 rounds 3 and 4): judges each fixture in eval/calibration once. Each fixture is a saved run-2 guide
// with planted edits and the verdicts it expects (docs/measurements/t16.md): Slack (facts 2 and 5 flipped, fact 1 untouched, fact 3 stated
// in one of its two parts, fact 4 deleted) and Linear (fact 5 keeps one part; the other is only about another provider).
// Exits 1 when a controlled fact gets another verdict.
// npx tsx --env-file=.dev.vars scripts/judge-calibration.ts [--judge-model <id>]
import Anthropic from '@anthropic-ai/sdk';
import { readdirSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { MODELS } from '../agent/config';
import { makeJudge } from '../eval/judge';
import { calibrationMisses } from '../eval/stability';
import { Guide } from '../shared/guide';

const { values } = parseArgs({ options: { 'judge-model': { type: 'string', default: MODELS.judge } } });
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const judge = makeJudge(new Anthropic(), (m) => console.error(m), values['judge-model']);
const slugs = readdirSync('eval/calibration').filter((f) => f.endsWith('.expected.json')).map((f) => f.replace('.expected.json', ''));

let cost = 0;
const misses: string[] = [];
for (const slug of slugs) {
  const guide = Guide.parse(json(`eval/calibration/${slug}.json`));
  const facts = json(`eval/facts/${slug}.json`) as { fact: string; why_it_matters: string; source: string }[];
  const expected = json(`eval/calibration/${slug}.expected.json`) as Record<string, string>;
  const out = await judge(guide, facts);
  cost += out.cost_usd;
  console.log(`\n${slug}\n| Fact | Expected | Got | Quotes |\n|---|---|---|---|`);
  out.verdicts.forEach((v, i) => console.log(`| fact_${i + 1} | ${expected[`fact_${i + 1}`] ?? '(not controlled)'} | ${v.verdict} | ${v.quotes.join(' / ')} |`));
  misses.push(...calibrationMisses(out.verdicts, expected).map((m) => `${slug} ${m}`));
}
console.log(`\n${values['judge-model']}: ${misses.length ? `MISS: ${misses.join('; ')}` : 'every controlled fact as expected'}. Cost ${cost.toFixed(4)} USD.`);
process.exit(misses.length ? 1 : 0);
