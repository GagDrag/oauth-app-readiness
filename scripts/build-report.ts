// Builds data/report.json from the latest eval result, the hand-check logs and the field notes (spec section 10).
// npx tsx scripts/build-report.ts
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { type AppResult, runSummary, TARGET_SECONDS } from '../eval/compare';
import { FieldNote } from '../shared/guide';
import { Report } from '../shared/report';
import { normalise } from '../shared/slug';

type Result = { run_at: string; fake: boolean; spent_usd: number; apps: AppResult[] };

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const files = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => `${dir}/${f}`) : []);

const latest = (files('eval/results').map(json) as Result[]).sort((a, b) => a.run_at.localeCompare(b.run_at)).at(-1);
if (!latest) {
  console.error('No eval result in eval/results/. Run npx tsx eval/run.ts first.');
  process.exit(1);
}

// Field note files are named by provider (github, slack, google); the slug is the guide they belong to.
const slugOf = (path: string) => {
  const name = path.split('/').pop()!.replace(/\.json$/, '');
  const n = normalise(name);
  return 'error' in n ? name : n.slug;
};

const report = Report.parse({
  updated_on: new Date().toISOString().slice(0, 10),
  evals: latest.apps.flatMap((a) => a.rows),
  hand_checks: files('data/handcheck').flatMap(json),
  field_notes: files('data/field-notes').flatMap((p) => (json(p) as unknown[]).map((note) => ({ ...FieldNote.parse(note), slug: slugOf(p) }))),
  eval_run: { run_at: latest.run_at, fake: latest.fake, ...runSummary(latest.apps), target_seconds: TARGET_SECONDS, spent_usd: latest.spent_usd },
});
writeFileSync('data/report.json', JSON.stringify(report, null, 2) + '\n');
console.log(
  `Wrote data/report.json from the run of ${latest.run_at}${latest.fake ? ' (a --fake run: not real eval numbers)' : ''}: ` +
    `${report.evals.length} eval rows, ${report.hand_checks.length} hand checks, ${report.field_notes.length} field notes.`,
);
