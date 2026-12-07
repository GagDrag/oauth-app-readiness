// Runs the verifier over one guide file and prints the outcome counts, cost and time.
// Usage: npx tsx --env-file=.dev.vars scripts/verify-guide.ts <file> [--write] [--all] [--unreachable | --pending]
// --write saves the checked guide back to the file. --all lifts the Worker's fetch caps and the page cut, so every cited page is checked in full.
// --unreachable re-checks only the claims marked "could not re-check", --pending only those never checked ("not checked");
// every other claim keeps its level and verdict.
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync, writeFileSync } from 'node:fs';
import { verifyGuide } from '../agent/verify';
import { Guide, claimsOf } from '../shared/guide';

const FLAGS = ['--write', '--all', '--unreachable', '--pending'];
const [file, ...flags] = process.argv.slice(2);
// --unreachable and --pending pick different claims; both at once would silently run only one.
if (!file || flags.some((f) => !FLAGS.includes(f)) || (flags.includes('--unreachable') && flags.includes('--pending'))) {
  console.error('Usage: npx tsx --env-file=.dev.vars scripts/verify-guide.ts <file> [--write] [--all] [--unreachable | --pending]');
  process.exit(1);
}

const guide = Guide.parse(JSON.parse(readFileSync(file, 'utf8')));
const pick = flags.includes('--unreachable') ? 'unreachable' : flags.includes('--pending') ? 'pending' : undefined;
const only = pick ? new Set(claimsOf(guide).filter(({ claim }) => claim.verify === pick).map(({ path }) => path)) : undefined;
// The verifier skips a claim without an http source, so the other claims go in without sources and come back from the file.
const input = structuredClone(guide);
// no_source keeps them out of the verifier's own counts too, so its log line counts only the claims re-checked.
if (only) for (const { path, claim } of claimsOf(input)) if (!only.has(path)) Object.assign(claim, { sources: [], verify: 'no_source' });
const before = new Map(claimsOf(guide).map(({ path, claim }) => [path, claim]));
const outcomes: Record<string, number> = {};
const changes: string[] = [];
const t0 = Date.now();
const { guide: verified, cost_usd, split, split_paths } = await verifyGuide(
  input,
  {},
  (e) => {
    if (e.type !== 'verify' || (only && !only.has(e.path))) return;
    outcomes[e.verify] = (outcomes[e.verify] ?? 0) + 1;
    const was = before.get(e.path)!;
    if (e.verify !== 'confirmed' && (e.level !== was.level || e.verify !== was.verify)) changes.push(`${e.path}: ${was.level} -> ${e.level} (${e.verify})`);
  },
  { anthropic: new Anthropic(), fetch, now: Date.now, log: (message, data) => console.log(message, JSON.stringify(data)) },
  flags.includes('--all') ? { fetches: Infinity, requests: Infinity, pageChars: Infinity } : undefined,
);
const checked = only ? structuredClone(guide) : verified;
if (only) {
  const fresh = new Map(claimsOf(verified).map(({ path, claim }) => [path, claim]));
  for (const { path, claim } of claimsOf(checked)) if (only.has(path)) Object.assign(claim, fresh.get(path));
}
Guide.parse(checked);

console.log(JSON.stringify({ file, outcomes, split, cost_usd: Number(cost_usd.toFixed(4)), seconds: (Date.now() - t0) / 1000 }, null, 2));
console.log(changes.join('\n'));
if (split_paths.length) console.log('split (votes disagreed, downgraded):\n' + split_paths.join('\n'));
if (flags.includes('--write')) writeFileSync(file, JSON.stringify(checked, null, 2) + '\n');
