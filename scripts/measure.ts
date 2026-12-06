// T00 spike client. Runs the research call from Node, or through the deployed route with --via.
// Usage:
//   tsx --env-file=.dev.vars scripts/measure.ts research <slug> <app> <model> <out.json>
//   tsx --env-file=.dev.vars scripts/measure.ts writer <research.json> <out.json>
//   MEASURE_TOKEN=... tsx scripts/measure.ts via <worker-url> <slug> <app> <model> <out.json>
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync, writeFileSync } from 'node:fs';
import { researchCall, shares, writerCall, type ResearchResult } from './measure-call';

const [mode, ...args] = process.argv.slice(2);
const log = (p: { t: number; kind: string; text: string }) => console.log(`${p.t.toFixed(1)}s ${p.kind} ${p.text}`);

if (mode === 'research') {
  const [slug, app, model, out] = args;
  const r = await researchCall(new Anthropic(), model, app, slug, log);
  writeFileSync(out, JSON.stringify(r, null, 2));
  console.log(JSON.stringify({ ...summary(r) }));
} else if (mode === 'writer') {
  const [input, out] = args;
  const r = JSON.parse(readFileSync(input, 'utf8')) as ResearchResult;
  const w = await writerCall(new Anthropic(), 'claude-sonnet-5-5', r.app, r.claims);
  writeFileSync(out, JSON.stringify(w, null, 2));
  console.log(JSON.stringify({ seconds: w.seconds, stop_reason: w.stop_reason, valid: w.valid, usage: w.usage, cost_usd: w.cost_usd }));
} else if (mode === 'via') {
  const [base, slug, app, model, out] = args;
  const start = Date.now();
  const res = await fetch(`${base}/api/_measure`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.MEASURE_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ slug, app, model }),
  });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  let text = '', first: number | null = null;
  for await (const chunk of res.body.pipeThrough(new TextDecoderStream())) {
    first ??= (Date.now() - start) / 1000;
    text += chunk;
  }
  const lines = text.trim().split('\n');
  const r = JSON.parse(lines.at(-1)!) as ResearchResult;
  writeFileSync(out, JSON.stringify(r, null, 2));
  console.log(JSON.stringify({ client_seconds: (Date.now() - start) / 1000, client_first_byte: first, ...summary(r) }));
} else {
  console.error('modes: research | writer | via');
  process.exit(1);
}

function summary(r: ResearchResult) {
  const { progress, claims, content, ...rest } = r;
  return { ...rest, ...shares(r), not_found: r.not_found.length };
}
