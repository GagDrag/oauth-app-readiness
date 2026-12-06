// Builds data/report.json from one eval result, the hand-check logs and the field notes (spec section 10).
// npx tsx scripts/build-report.ts eval/results/<file>.json [--fake] [--partial]
// Refuses a --fake run unless --fake is passed, and a run that is not the 13 hand-checked apps once each unless --partial is passed.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { type AppResult, coversHandChecked, passTable, runSummary, TARGET_SECONDS } from '../eval/compare';
import { FieldNote } from '../shared/guide';
import { Report } from '../shared/report';
import { normalise } from '../shared/slug';

type Result = { run_at: string; fake: boolean; finished?: boolean; spent_usd: number; retries: number; apps: AppResult[] };

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { fake: { type: 'boolean', default: false }, partial: { type: 'boolean', default: false } },
});
const stop = (message: string) => {
  console.error(message);
  process.exit(1);
};
if (positionals.length !== 1) stop('Usage: npx tsx scripts/build-report.ts eval/results/<file>.json [--fake] [--partial]');

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const files = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => `${dir}/${f}`) : []);

const result = json(positionals[0]) as Result;
if (result.fake && !values.fake) stop(`${positionals[0]} is a --fake run. Pass --fake to build a report from it anyway; never commit that report.`);
if (!values.partial && (result.finished === false || !coversHandChecked(result.apps)))
  stop(`${positionals[0]} is not a finished run of the 13 hand-checked apps, each once with a valid guide. Pass --partial to build from it anyway.`);

// Field note files are named by provider (github, slack, google); the slug is the guide they belong to.
const slugOf = (path: string) => {
  const name = path.split('/').pop()!.replace(/\.json$/, '');
  const n = normalise(name);
  return 'error' in n ? name : n.slug;
};

const checks = passTable(result.apps);
const report = Report.parse({
  updated_on: new Date().toISOString().slice(0, 10),
  evals: result.apps.flatMap((a) => a.rows),
  hand_checks: files('data/handcheck').flatMap(json),
  field_notes: files('data/field-notes').flatMap((p) => (json(p) as unknown[]).map((note) => ({ ...FieldNote.parse(note), slug: slugOf(p) }))),
  eval_run: {
    run_at: result.run_at,
    fake: result.fake,
    ...runSummary(result.apps),
    target_seconds: TARGET_SECONDS,
    spent_usd: result.spent_usd,
    retries: result.retries,
    checks,
    passed: checks.every((c) => c.pass),
  },
});
writeFileSync('data/report.json', JSON.stringify(report, null, 2) + '\n');
console.log(
  `Wrote data/report.json from the run of ${result.run_at}${result.fake ? ' (a --fake run: not real eval numbers)' : ''}: ` +
    `${report.evals.length} eval rows, ${report.hand_checks.length} hand checks, ${report.field_notes.length} field notes, ${report.eval_run!.passed ? 'passed' : 'not passed'}.`,
);
