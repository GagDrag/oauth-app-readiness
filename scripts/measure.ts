// TEMPORARY (CPU measurement after ADR 0011) client for POST /api/_measure on a deployed Worker.
// Starts one real run through the proxy path (costs one run, about 0.20 to 0.40 USD), so wrangler tail shows the Worker's CPU time
// for the proxy request and for the settle request the agent function sends back.
// Usage: MEASURE_TOKEN=... npx tsx scripts/measure.ts <worker-url> <app> <out-file>
import { writeFileSync } from 'node:fs';
import { parseSse } from '../shared/events';

const [base, app, out] = process.argv.slice(2);
const token = process.env.MEASURE_TOKEN;
if (!base || !app || !out || !token) {
  console.error('Usage: MEASURE_TOKEN=... npx tsx scripts/measure.ts <worker-url> <app> <out-file>');
  process.exit(1);
}

const start = performance.now();
const res = await fetch(new URL('/api/_measure', base), {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify({ app }),
});
let firstByte: number | undefined;
let text = '';
for await (const chunk of res.body?.pipeThrough(new TextDecoderStream()) ?? []) {
  firstByte ??= (performance.now() - start) / 1000;
  text += chunk;
}
writeFileSync(out, text);
const last = res.ok ? parseSse(text).at(-1) : undefined;
console.log(
  JSON.stringify({
    status: res.status,
    first_byte_s: firstByte === undefined ? null : Number(firstByte.toFixed(2)),
    total_s: Number(((performance.now() - start) / 1000).toFixed(2)),
    bytes: Buffer.byteLength(text),
    last: last?.type === 'done' ? last : (last ?? text.slice(0, 200)),
  }),
);
