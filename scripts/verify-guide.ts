// Runs the verifier over one guide file and prints the outcome counts, cost and time.
// Usage: npx tsx --env-file=.dev.vars scripts/verify-guide.ts <file> [--write] [--all]
// --write saves the checked guide back to the file. --all lifts the Worker's fetch caps and the page cut, so every cited page is checked in full.
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync, writeFileSync } from 'node:fs';
import { verifyGuide } from '../agent/verify';
import { Guide, claimsOf } from '../shared/guide';

const [file, ...flags] = process.argv.slice(2);
if (!file || flags.some((f) => f !== '--write' && f !== '--all')) {
  console.error('Usage: npx tsx --env-file=.dev.vars scripts/verify-guide.ts <file> [--write] [--all]');
  process.exit(1);
}

const guide = Guide.parse(JSON.parse(readFileSync(file, 'utf8')));
const before = new Map(claimsOf(guide).map(({ path, claim }) => [path, claim.level]));
const outcomes: Record<string, number> = {};
const changes: string[] = [];
const t0 = Date.now();
const { guide: checked, cost_usd, split, split_paths } = await verifyGuide(
  guide,
  {},
  (e) => {
    if (e.type !== 'verify') return;
    outcomes[e.verify] = (outcomes[e.verify] ?? 0) + 1;
    if (e.verify !== 'confirmed') changes.push(`${e.path}: ${before.get(e.path)} -> ${e.level} (${e.verify})`);
  },
  { anthropic: new Anthropic(), fetch, now: Date.now, log: (message, data) => console.log(message, JSON.stringify(data)) },
  flags.includes('--all') ? { fetches: Infinity, requests: Infinity, pageChars: Infinity } : undefined,
);
Guide.parse(checked);

console.log(JSON.stringify({ file, outcomes, split, cost_usd: Number(cost_usd.toFixed(4)), seconds: (Date.now() - t0) / 1000 }, null, 2));
console.log(changes.join('\n'));
if (split_paths.length) console.log('split (votes disagreed, downgraded):\n' + split_paths.join('\n'));
if (flags.includes('--write')) writeFileSync(file, JSON.stringify(checked, null, 2) + '\n');
