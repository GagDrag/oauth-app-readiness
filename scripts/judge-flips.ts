// Counts the key facts whose verdict differs between two judgings of the same saved guides (judge stability, T16 round 3).
// npx tsx scripts/judge-flips.ts <first result file> <second result file>
import { readFileSync } from 'node:fs';
import type { Result } from '../eval/history';
import { flips } from '../eval/stability';

const [a, b] = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, 'utf8')) as Result & { rejudge_usd?: number });
if (!a || !b) {
  console.error('Usage: npx tsx scripts/judge-flips.ts <first result file> <second result file>');
  process.exit(1);
}
const out = flips(a.apps, b.apps);
const facts = a.apps.filter((x) => x.ok).length * 5;
console.log(out.join('\n'));
console.log(`${out.length} of ${facts} facts flipped. Judge cost: ${(a.rejudge_usd ?? 0).toFixed(4)} and ${(b.rejudge_usd ?? 0).toFixed(4)} USD.`);
