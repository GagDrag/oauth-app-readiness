// Calibration of the key-fact judge (T16 round 3): judges the Slack fixture once. The fixture is a saved run-2 guide with the plain opposite
// of facts 2 and 5 planted, fact 1 untouched, fact 3 stated in one of its two parts and fact 4 deleted (docs/measurements/t16.md). Exits 1 when a controlled fact gets another verdict.
// npx tsx --env-file=.dev.vars scripts/judge-calibration.ts [--judge-model <id>]
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { MODELS } from '../agent/config';
import { makeJudge } from '../eval/judge';
import { calibrationMisses } from '../eval/stability';
import { Guide } from '../shared/guide';

const { values } = parseArgs({ options: { 'judge-model': { type: 'string', default: MODELS.judge } } });
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const guide = Guide.parse(json('eval/calibration/slack.json'));
const facts = json('eval/facts/slack.json') as { fact: string; why_it_matters: string; source: string }[];
const expected = json('eval/calibration/slack.expected.json') as Record<string, string>;

const judge = makeJudge(new Anthropic(), (m) => console.error(m), values['judge-model']);
const out = await judge(guide, facts);
console.log('| Fact | Expected | Got | Quotes |\n|---|---|---|---|');
out.verdicts.forEach((v, i) => console.log(`| fact_${i + 1} | ${expected[`fact_${i + 1}`] ?? '(not controlled)'} | ${v.verdict} | ${v.quotes.join(' / ')} |`));
const misses = calibrationMisses(out.verdicts, expected);
console.log(`\n${values['judge-model']}: ${misses.length ? `MISS: ${misses.join('; ')}` : 'every controlled fact as expected'}. Split votes ${out.split_votes}, dropped votes ${out.dropped_votes}. Cost ${out.cost_usd.toFixed(4)} USD.`);
process.exit(misses.length ? 1 : 0);
