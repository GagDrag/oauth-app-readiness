// Builds data/report.json from every eval result in eval/results, the hand-check logs and the field notes (spec section 10).
// npx tsx scripts/build-report.ts
// The report keeps every real, finished run of the 13 hand-checked apps, newest first (FAILs included); the newest is shown in full.
// Fake runs and unfinished or partial runs are left out, and the script says which; a real run the spend cap stopped early is kept as a FAIL.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { passTable, runSummary, TARGET_SECONDS } from '../eval/compare';
import { type Agent, evalRows, publishable, type Result, runEntry } from '../eval/history';
import { FieldNote } from '../shared/guide';
import { Report } from '../shared/report';
import { normalise } from '../shared/slug';

const { positionals } = parseArgs({ allowPositionals: true, options: {} });
const stop = (message: string) => {
  console.error(message);
  process.exit(1);
};
if (positionals.length) stop('Usage: npx tsx scripts/build-report.ts (it reads every result file in eval/results)');

const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const files = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => `${dir}/${f}`) : []);

const AGENTS = 'eval/results/agents.json'; // which agent each result file measured; the result files themselves are never edited
const agents = new Map((json(AGENTS) as Agent[]).map((a) => [`eval/results/${a.file}`, a]));
const { kept, skipped } = publishable(files('eval/results').filter((p) => p !== AGENTS).map((path) => ({ path, result: json(path) as Result })));
for (const s of skipped) console.error(`Left out ${s}`);
if (!kept.length) stop('No real, finished run of the 13 hand-checked apps in eval/results.');
const runs = kept.map((f) => {
  const agent = agents.get(f.path);
  if (!agent) stop(`${f.path} has no entry in ${AGENTS}`);
  return runEntry(f, agent);
});
const latest = kept[0].result;

// Field note files are named by provider (github, slack, google); the slug is the guide they belong to.
const slugOf = (path: string) => {
  const name = path.split('/').pop()!.replace(/\.json$/, '');
  const n = normalise(name);
  return 'error' in n ? name : n.slug;
};

const { checks, passed } = runs[0]; // the same table as the latest history row
const report = Report.parse({
  updated_on: new Date().toISOString().slice(0, 10),
  evals: evalRows(latest),
  hand_checks: files('data/handcheck').flatMap(json),
  field_notes: files('data/field-notes').flatMap((p) => (json(p) as unknown[]).map((note) => ({ ...FieldNote.parse(note), slug: slugOf(p) }))),
  eval_run: {
    run_at: latest.run_at,
    fake: latest.fake,
    ...runSummary(latest.apps),
    target_seconds: TARGET_SECONDS,
    spent_usd: latest.spent_usd + (latest.rejudge_usd ?? 0), // a re-judge adds its judge calls to the run's own spend
    retries: latest.retries,
    checks,
    passed,
    ...(runs[0].note ? { note: runs[0].note } : {}),
  },
  runs,
});
writeFileSync('data/report.json', JSON.stringify(report, null, 2) + '\n');
console.log(
  `Wrote data/report.json from ${kept[0].path} (${runs.length} runs in the history): ` +
    `${report.evals.length} eval rows, ${report.hand_checks.length} hand checks, ${report.field_notes.length} field notes, ${report.eval_run!.passed ? 'passed' : 'not passed'}.`,
);
