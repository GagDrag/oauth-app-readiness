// Validates every guide in data/guides/ and data/batch/guides/ and upserts it into D1.
// Usage: tsx scripts/load-guides.ts --local | --remote
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Guide } from '../shared/guide';

const target = process.argv[2];
if (target !== '--local' && target !== '--remote') {
  console.error('Usage: tsx scripts/load-guides.ts --local | --remote');
  process.exit(1);
}

const D1_MAX_STATEMENT_BYTES = 100_000; // D1 rejects a single SQL statement larger than 100 KB
const sql = (s: string) => `'${s.replaceAll("'", "''")}'`;
const now = new Date().toISOString();
const statements: string[] = [];
for (const dir of ['data/guides', 'data/batch/guides']) {
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const guide = Guide.parse(JSON.parse(readFileSync(join(dir, file), 'utf8'))); // throws with the failing rule
    if (`${guide.meta.slug}.json` !== file) throw new Error(`${dir}/${file}: slug is ${guide.meta.slug}`);
    const statement =
      `INSERT INTO guides (slug, json, badge, status, updated_at) VALUES (${sql(guide.meta.slug)}, ${sql(JSON.stringify(guide))}, ${sql(guide.meta.badge)}, 'ready', ${sql(now)}) ` +
        `ON CONFLICT(slug) DO UPDATE SET json = excluded.json, badge = excluded.badge, status = 'ready', updated_at = excluded.updated_at;`;
    const bytes = Buffer.byteLength(statement);
    if (bytes > D1_MAX_STATEMENT_BYTES) throw new Error(`${dir}/${file}: the INSERT is ${bytes} bytes, over D1's 100 KB statement limit. Shorten the guide.`);
    statements.push(statement);
  }
}

const file = join(mkdtempSync(join(tmpdir(), 'guides-')), 'load.sql');
writeFileSync(file, statements.join('\n') + '\n');
// target is one of two fixed flags and file is a temp path we created, so the command string is safe.
execSync(`npx wrangler d1 execute guides_db ${target} --yes --file "${file}"`, { stdio: 'inherit' });
console.log(`loaded ${statements.length} guide(s) ${target === '--local' ? 'locally' : 'into the remote database'}`);
