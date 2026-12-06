// Judge stability (T16 round 3): which facts change verdict between two judgings of the same saved guides.
import type { AppResult, FactVerdict } from './compare';

const verdictOf = (a: AppResult, i: number) => a.facts[i]?.verdict ?? 'not judged';

/** One line per fact whose verdict differs between two judgings, in the order of the first; apps with no guide in either are skipped. */
export function flips(a: AppResult[], b: AppResult[]): string[] {
  return a.flatMap((x) => {
    const y = b.find((app) => app.slug === x.slug);
    if (!y || !x.ok || !y.ok) return [];
    const n = Math.max(x.facts.length, y.facts.length);
    return Array.from({ length: n }, (_, i) => [verdictOf(x, i), verdictOf(y, i)] as const)
      .map(([p, q], i) => (p === q ? '' : `${x.slug} fact_${i + 1}: ${p} -> ${q}`))
      .filter(Boolean);
  });
}

/** Calibration (eval/calibration/): each controlled fact whose verdict is not the expected one; a fact with no verdict counts as not judged. */
export function calibrationMisses(verdicts: FactVerdict[], expected: Record<string, string>): string[] {
  return Object.entries(expected).flatMap(([field, want]) => {
    const got = verdicts[Number(field.replace('fact_', '')) - 1]?.verdict ?? 'not judged';
    return got === want ? [] : [`${field}: expected ${want}, got ${got}`];
  });
}
