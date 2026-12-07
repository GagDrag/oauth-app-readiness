// Validates every guide in data/guides/ and data/batch/guides/ and upserts it into D1.
// Usage: tsx scripts/load-guides.ts --local | --remote
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { HAND_CHECKED } from '../eval/compare';
import { Guide } from '../shared/guide';

const D1_MAX_STATEMENT_BYTES = 100_000; // D1 rejects a single SQL statement larger than 100 KB
const sql = (s: string) => `'${s.replaceAll("'", "''")}'`;

/**
 * The upsert for one guide file. A batch file must be an agent guide for a slug no hand-checked guide has. An agent guide never replaces a
 * hand-checked row or a newer agent row (a live run checked later). An unchanged file writes nothing, so updated_at (the 30-day clock) holds.
 */
export function statementFor(dir: string, file: string, text: string, handChecked: Set<string>, now: string, batch: boolean): string {
  const guide = Guide.parse(JSON.parse(text)); // throws with the failing rule
  if (`${guide.meta.slug}.json` !== file) throw new Error(`${dir}/${file}: slug is ${guide.meta.slug}`);
  if (batch && (guide.meta.badge !== 'agent_generated' || handChecked.has(guide.meta.slug))) {
    throw new Error(`${dir}/${file}: a batch guide must be agent_generated and must not share a slug with a hand-checked guide`);
  }
  const statement =
    `INSERT INTO guides (slug, json, badge, status, updated_at) VALUES (${sql(guide.meta.slug)}, ${sql(JSON.stringify(guide))}, ${sql(guide.meta.badge)}, 'ready', ${sql(now)}) ` +
    `ON CONFLICT(slug) DO UPDATE SET json = excluded.json, badge = excluded.badge, status = 'ready', updated_at = excluded.updated_at` +
    ' WHERE guides.json IS NOT excluded.json' +
    (guide.meta.badge === 'agent_generated'
      ? " AND guides.badge != 'hand_checked' AND coalesce(json_extract(guides.json, '$.meta.checked_on'), '') <= json_extract(excluded.json, '$.meta.checked_on');"
      : ';');
  const bytes = Buffer.byteLength(statement);
  if (bytes > D1_MAX_STATEMENT_BYTES) throw new Error(`${dir}/${file}: the INSERT is ${bytes} bytes, over D1's 100 KB statement limit. Shorten the guide.`);
  return statement;
}

function main() {
  const target = process.argv[2];
  if (target !== '--local' && target !== '--remote') {
    console.error('Usage: tsx scripts/load-guides.ts --local | --remote');
    process.exit(1);
  }
  const now = new Date().toISOString();
  const jsonFiles = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : []);
  const handChecked = new Set([...HAND_CHECKED, ...jsonFiles('data/guides').map((f) => f.replace(/\.json$/, ''))]);
  const statements = ['data/guides', 'data/batch/guides'].flatMap((dir) => jsonFiles(dir).map((f) => statementFor(dir, f, readFileSync(join(dir, f), 'utf8'), handChecked, now, dir === 'data/batch/guides')));

  const file = join(mkdtempSync(join(tmpdir(), 'guides-')), 'load.sql');
  writeFileSync(file, statements.join('\n') + '\n');
  // target is one of two fixed flags and file is a temp path we created, so the command string is safe.
  execSync(`npx wrangler d1 execute guides_db ${target} --yes --file "${file}"`, { stdio: 'inherit' });
  console.log(`loaded ${statements.length} guide(s) ${target === '--local' ? 'locally' : 'into the remote database'}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
