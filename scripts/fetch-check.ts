// Fetches every page cited by the guides given, with the verifier's own fetch, and records what happened. No model calls.
// Usage: npx tsx scripts/fetch-check.ts <file or dir>... [--unreachable] [--out <file.json>]
// --unreachable keeps only URLs cited by claims the verifier marked unreachable. Prints one row per URL.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fetchText, findQuote } from '../agent/verify';
import { Guide, claimsOf } from '../shared/guide';

const args = process.argv.slice(2);
const onlyUnreachable = args.includes('--unreachable');
const outAt = args.indexOf('--out');
const out = outAt >= 0 ? args[outAt + 1] : undefined;
const paths = args.filter((a, i) => !a.startsWith('--') && (outAt < 0 || i !== outAt + 1));
if (!paths.length) {
  console.error('Usage: npx tsx scripts/fetch-check.ts <file or dir>... [--unreachable] [--out <file.json>]');
  process.exit(1);
}
const files = paths.flatMap((p) => (statSync(p).isDirectory() ? readdirSync(p).filter((f) => f.endsWith('.json')).map((f) => join(p, f)) : [p]));

type Cite = { slug: string; verify: string; quote: string; official: string[] };
const cites = new Map<string, Cite[]>();
for (const f of files) {
  const guide = Guide.parse(JSON.parse(readFileSync(f, 'utf8')));
  for (const { claim } of claimsOf(guide)) {
    if (onlyUnreachable && claim.verify !== 'unreachable') continue;
    for (const s of claim.sources) if (/^https?:\/\//i.test(s.url)) cites.set(s.url, [...(cites.get(s.url) ?? []), { slug: guide.meta.slug, verify: claim.verify, quote: s.quote, official: guide.meta.official_domains }]);
  }
}

/** One URL through fetchText, with every request it made recorded. */
async function check(url: string, list: Cite[]) {
  const hops: { url: string; status?: number; type?: string | null; length?: string | null; location?: string | null; error?: string }[] = [];
  const spy = (async (u: string, init?: RequestInit) => {
    const hop: (typeof hops)[number] = { url: u };
    hops.push(hop);
    try {
      const res = await fetch(u, init);
      Object.assign(hop, { status: res.status, type: res.headers.get('content-type'), length: res.headers.get('content-length'), location: res.headers.get('location') });
      return res;
    } catch (err) {
      const e = err as Error & { cause?: { code?: string; message?: string } };
      hop.error = [e.name, e.message, e.cause?.code, e.cause?.message].filter(Boolean).join(': ');
      throw err;
    }
  }) as typeof fetch;
  const t0 = Date.now();
  const text = (await fetchText(url, spy, { left: 20 }, [...new Set(list.flatMap((c) => c.official))]))?.text ?? null;
  const quotes = list.filter((c) => c.quote.trim());
  const found = text == null ? 0 : quotes.filter((c) => findQuote(text, c.quote).found).length;
  return { url, host: new URL(url).hostname, claims: list.length, slugs: [...new Set(list.map((c) => c.slug))], ms: Date.now() - t0, chars: text?.length ?? null, quotes: quotes.length, found, hops };
}

const urls = [...cites.keys()];
const rows: Awaited<ReturnType<typeof check>>[] = [];
let next = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  while (next < urls.length) {
    const u = urls[next++];
    rows.push(await check(u, cites.get(u)!));
  }
}));
rows.sort((a, b) => a.host.localeCompare(b.host) || a.url.localeCompare(b.url));
if (out) writeFileSync(out, JSON.stringify(rows, null, 2) + '\n');
for (const r of rows) {
  const last = r.hops.at(-1);
  console.log([r.url, r.claims, r.ms + 'ms', r.chars ?? 'null', r.found + '/' + r.quotes, r.hops.map((h) => h.error ?? h.status).join('>'), last?.type ?? ''].join('\t'));
}
console.log(`${rows.length} URLs, ${rows.filter((r) => r.chars !== null).length} read, ${rows.reduce((n, r) => n + r.claims, 0)} cites, ${rows.reduce((n, r) => n + r.found, 0)} of ${rows.reduce((n, r) => n + r.quotes, 0)} quotes found`);
