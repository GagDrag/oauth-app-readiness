import { describe, expect, it } from 'vitest';
import { KNOWN, typo } from './known';
import { TOOLKIT_NAMES } from './composio';
import { normalise } from './slug';

// The "Did you mean" code as it was before its CPU fix (a new key map and a full table on every call), kept as the
// reference: the fix must not change one answer.
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
function oldDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
function oldNearest(typed: string, library: string[], toolkits: string[]): string | undefined {
  const k = key(typed);
  const known = new Map<string, { name: string; library: boolean }>();
  for (const name of toolkits) known.set(key(name), { name, library: false });
  for (const name of library) known.set(key(name), { name, library: true }).set(key(name.replace(/\s*\(.*\)\s*$/, '')), { name, library: true });
  if (known.has(k)) return undefined;
  let best = Infinity;
  let near: { name: string; library: boolean }[] = [];
  for (const [nk, entry] of known) {
    const shorter = Math.min(k.length, nk.length);
    const allowed = shorter <= 3 ? 0 : shorter <= 11 ? 1 : 2;
    if (Math.abs(k.length - nk.length) > allowed) continue;
    const d = oldDistance(k, nk);
    if (d > allowed || d > best) continue;
    if (d < best) [best, near] = [d, []];
    if (!near.some((n) => n.name === entry.name)) near.push(entry);
  }
  if (near.length === 1) return near[0].name;
  const inLibrary = near.filter((n) => n.library);
  return inLibrary.length === 1 ? inLibrary[0].name : undefined;
}
function oldTypo(typed: string): string | undefined {
  const q = typed.trim();
  const n = normalise(q);
  if ('error' in n || n.toolkit || /^[a-z][a-z0-9+.-]*:\/\//i.test(q) || (q.includes('.') && !q.includes(' '))) return undefined;
  return oldNearest(q, KNOWN.map((k) => k.app), TOOLKIT_NAMES);
}

describe('typo after the CPU fix', () => {
  it('gives the same answer as before for every known name and three typos of each', () => {
    const names = [...new Set([...KNOWN.map((k) => k.app), ...TOOLKIT_NAMES])];
    const inputs = [
      'notionn', 'Google Calendr', 'Patreoen', 'Patreon', 'Asanna', 'Githb', 'Gmial', 'Constnt Contat',
      ...names.flatMap((n) => [n, n.slice(0, -1), n[0] + n, n.length > 1 ? n[1] + n[0] + n.slice(2) : n]),
    ];
    const answers = inputs.map((q) => [q, typo(q), oldTypo(q)] as const);
    expect(answers.filter(([, now, was]) => now !== was)).toEqual([]);
    expect(answers.filter(([, now]) => now).length).toBeGreaterThan(names.length); // the typos do get suggestions
    expect([typo('notionn'), typo('Google Calendr'), typo('Patreoen')]).toEqual(['Notion', 'Google Calendar', undefined]);
  }, 60_000); // about 3,000 inputs through the old code too
});
