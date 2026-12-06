// Runs the research call for one app and prints its events and claim table.
// npx tsx --env-file=.dev.vars scripts/research.ts <app> [--record] [--raw file.jsonl]
// --record saves the raw stream events to agent/fixtures/research-<slug>.jsonl for offline tests.
// --replay replays that file instead of calling the API (no cost; wall time is not meaningful).
// --raw writes every request's raw stream to file.jsonl (debug; put it outside the repo).
import Anthropic from '@anthropic-ai/sdk';
import { BetaMessageStream } from '@anthropic-ai/sdk/lib/BetaMessageStream';
import { readFileSync, writeFileSync } from 'node:fs';
import { research, toolkitPageUrl } from '../agent/research';
import type { RunEvent } from '../shared/events';
import { normalise } from '../shared/slug';
import { recordRaw } from './record';

const args = process.argv.slice(2);
const USAGE = 'usage: scripts/research.ts <app> [--record | --replay | --raw file.jsonl]';
const rawAt = args.indexOf('--raw');
const rawPath = rawAt >= 0 ? args[rawAt + 1] : undefined;
if (rawAt >= 0 && (!rawPath || rawPath.startsWith('--'))) {
  console.error(`--raw needs a file path. ${USAGE}`);
  process.exit(1);
}
const query = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--raw').join(' ');
const n = normalise(query);
if (!query || 'error' in n) {
  console.error('error' in n ? n.error : USAGE);
  process.exit(1);
}

const fixture = `agent/fixtures/research-${n.slug}.jsonl`;
const client = new Anthropic();
const raw: string[] = [];
const replay = (text: string) =>
  BetaMessageStream.fromReadableStream(new ReadableStream({ start: (c) => (c.enqueue(new TextEncoder().encode(text)), c.close()) }));
const anthropic = args.includes('--replay')
  ? ({ beta: { messages: { stream: () => replay(readFileSync(fixture, 'utf8')) } } } as unknown as Anthropic)
  : args.includes('--record')
  ? ({
      beta: {
        messages: {
          stream: (params: Parameters<typeof client.beta.messages.stream>[0]) => {
            const s = client.beta.messages.stream(params);
            s.on('streamEvent', (e) => raw.push(JSON.stringify(e)));
            return s;
          },
        },
      },
    } as unknown as Anthropic)
  : rawPath
  ? recordRaw(client, rawPath)
  : client;

const counts: Record<string, number> = {};
const t0 = Date.now();
const sink = (e: RunEvent) => {
  counts[e.type] = (counts[e.type] ?? 0) + 1;
  const s = (Date.now() - t0) / 1000;
  console.log(`${s.toFixed(1).padStart(6)}s ${e.type.padEnd(11)} ${JSON.stringify(e).slice(0, 200)}`);
};

const r = await research({ query, app: n.app, toolkit: n.toolkit, toolkitPageUrl: toolkitPageUrl(n.toolkit) }, sink, {
  anthropic,
  fetch,
  now: Date.now,
  log: (m, d) => console.error(m, d ?? ''),
});
const seconds = (Date.now() - t0) / 1000;

if (raw.length) {
  writeFileSync(fixture, raw.join('\n') + '\n');
  console.log('recorded', fixture);
}

console.log('\nClaim table');
for (const c of r.claims) console.log(`${c.id.padEnd(4)} ${c.level.padEnd(10)} ${c.section.padEnd(17)} ${c.text}  [${c.citations.map((x) => x.url).join(' ')}]`);
console.log('\nNot found');
for (const nf of r.notFound) console.log(`${nf.section}: ${nf.what} (checked ${nf.checked.join(', ')})`);

const byLevel: Record<string, number> = {};
for (const c of r.claims) byLevel[c.level] = (byLevel[c.level] ?? 0) + 1;
console.log('\nSummary', JSON.stringify({
  app: n.app,
  events: counts,
  claims: r.claims.length,
  by_level: byLevel,
  not_found: r.notFound.length,
  dropped_lines: r.dropped,
  domains: r.domains,
  pages_kept: r.pages.size,
  searches: r.searches,
  usage: r.usage,
  cost_usd: Number(r.costUsd.toFixed(4)),
  seconds: Number(seconds.toFixed(1)),
}, null, 1));
