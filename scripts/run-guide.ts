// Runs runGuide in Node and prints every event with its time.
// npx tsx --env-file=.dev.vars scripts/run-guide.ts <app> [--out file.json] [--raw file.jsonl]
// --raw writes every request's raw stream to file.jsonl (debug; put it outside the repo).
import Anthropic from '@anthropic-ai/sdk';
import { writeFileSync } from 'node:fs';
import { runGuide } from '../agent/run';
import type { RunEvent } from '../shared/events';
import { Guide } from '../shared/guide';
import { recordRaw } from './record';

const args = process.argv.slice(2);
const USAGE = 'usage: scripts/run-guide.ts <app> [--out file.json] [--raw file.jsonl]';
const valueOf = (flag: string) => {
  const at = args.indexOf(flag);
  if (at < 0) return undefined;
  const v = args[at + 1];
  if (!v || v.startsWith('--')) {
    console.error(`${flag} needs a file path. ${USAGE}`);
    process.exit(1);
  }
  return v;
};
const out = valueOf('--out');
const raw = valueOf('--raw');
const query = args.filter((a, i) => !a.startsWith('--') && !['--out', '--raw'].includes(args[i - 1])).join(' ');
if (!query) {
  console.error(USAGE);
  process.exit(1);
}

const t0 = Date.now();
const at: Record<string, number> = {};
const counts: Record<string, number> = {};
const sink = (e: RunEvent) => {
  const s = (Date.now() - t0) / 1000;
  at[e.type] ??= s;
  counts[e.type] = (counts[e.type] ?? 0) + 1;
  const shown = e.type === 'guide' ? { type: 'guide', slug: e.guide.meta.slug } : e;
  console.log(`${s.toFixed(1).padStart(6)}s ${e.type.padEnd(11)} ${JSON.stringify(shown).slice(0, 180)}`);
};

const guide = await runGuide(query, sink, { anthropic: raw ? recordRaw(new Anthropic(), raw) : new Anthropic(), fetch, now: Date.now, log: (m, d) => console.error('log:', m, JSON.stringify(d ?? '')) });
Guide.parse(guide);
if (out) writeFileSync(out, JSON.stringify(guide, null, 2) + '\n');
console.log('\nSummary', JSON.stringify({
  slug: guide.meta.slug,
  first_event_s: at.started,
  first_research_event_s: Math.min(...['search', 'read', 'progress', 'claim'].map((t) => at[t] ?? Infinity)),
  guide_event_s: at.guide,
  total_s: (Date.now() - t0) / 1000,
  cost_usd: guide.meta.run.cost_usd,
  events: counts,
  tracks: guide.body.tracks.map((t) => ({ difficulty: t.difficulty, bands: [t.stages.own_account.band, t.stages.limited.band, t.stages.unlimited.band] })),
  valid: true,
  out,
}, null, 1));
