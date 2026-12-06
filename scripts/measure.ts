// TEMPORARY (CPU measurement) client for POST /api/_measure on a deployed Worker.
// Runs research, write, verify and full, each as its own request, so wrangler tail shows each step's CPU time.
// Usage: MEASURE_TOKEN=... npx tsx scripts/measure.ts <worker-url> <app> <out-dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [base, app, outDir] = process.argv.slice(2);
const token = process.env.MEASURE_TOKEN;
if (!base || !app || !outDir || !token) {
  console.error('Usage: MEASURE_TOKEN=... npx tsx scripts/measure.ts <worker-url> <app> <out-dir>');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

type Last = { error?: string; cost_usd?: number; research?: { pages: Record<string, string> }; guide?: unknown };

/** One request: saves the raw NDJSON, prints status, time to first byte, total time, bytes and cost, returns the last line. */
async function step(name: string, body: unknown): Promise<Last | undefined> {
  const start = performance.now();
  const res = await fetch(new URL('/api/_measure', base), {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  let firstByte: number | undefined;
  const chunks: Uint8Array[] = [];
  for await (const chunk of res.body ?? []) {
    firstByte ??= (performance.now() - start) / 1000;
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  writeFileSync(join(outDir, `${name}.ndjson`), text);
  let last: Last | undefined;
  try {
    last = JSON.parse(text.trim().split('\n').at(-1) ?? '');
  } catch {
    last = undefined;
  }
  console.log(
    JSON.stringify({
      step: name,
      status: res.status,
      first_byte_s: firstByte === undefined ? null : Number(firstByte.toFixed(2)),
      total_s: Number(((performance.now() - start) / 1000).toFixed(2)),
      bytes: Buffer.byteLength(text),
      cost_usd: last?.cost_usd ?? null,
      error: res.ok ? (last?.error ?? null) : text.slice(0, 200),
    }),
  );
  return res.ok && last && !last.error ? last : undefined;
}

const r = await step('research', { mode: 'research', app });
const w = r && (await step('write', { mode: 'write', app, research: r.research }));
if (w) await step('verify', { mode: 'verify', guide: w.guide, pages: r.research?.pages ?? {} });
await step('full', { mode: 'full', app });
