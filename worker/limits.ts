// Abuse limits for POST /api/generate as one pure function over counts (spec section 7, ADR 0007). SQL stays in index.ts.

export const RESERVE_USD = 0.6; // what a run reserves when it starts; replaced by its real cost when it ends
export const IP_RUNS_PER_DAY = 20; // the default and the most the IP_RUNS_PER_DAY var may allow
const FRESH_MS = 30 * 24 * 60 * 60 * 1000;
export const RUNNING_MS = 10 * 60 * 1000; // a run older than this was lost (closed tab) and counts as failed

export type Decision = 'cached' | 'running' | 'ip_limited' | 'paused' | 'go';

export type DecideInput = {
  cachedGuide: { badge: string; status: string; updated_at: string } | null;
  runningRow: { started_at: string } | null; // the newest run for this slug that is still running
  runsTodayForIp: number;
  ipRunsPerDay: number;
  spentTodayUsd: number; // real costs of finished runs plus reservations of running ones
  capUsd: number;
  reserveUsd: number;
  now: number;
};

const age = (iso: string, now: number) => now - Date.parse(iso);

export function decide(i: DecideInput): Decision {
  const g = i.cachedGuide;
  if (g?.status === 'ready' && (g.badge === 'hand_checked' || age(g.updated_at, i.now) < FRESH_MS)) return 'cached';
  if (i.runningRow && age(i.runningRow.started_at, i.now) < RUNNING_MS) return 'running';
  if (i.runsTodayForIp >= i.ipRunsPerDay) return 'ip_limited';
  if (i.spentTodayUsd + i.reserveUsd > i.capUsd) return 'paused';
  return 'go';
}

/** DAILY_SPEND_CAP_USD as a number from 0 to 10; anything else is 10, so the var can only make the cap stricter. */
export function capUsd(raw: string | undefined): number {
  const n = raw?.trim() ? Number(raw) : NaN;
  return n >= 0 && n <= 10 ? n : 10;
}

/** IP_RUNS_PER_DAY as a whole number from 0 to 20; anything else is 20, so the var can only make the limit stricter. */
export function ipRunsPerDay(raw: string | undefined): number {
  const t = raw?.trim() ?? '';
  return /^\d{1,2}$/.test(t) && Number(t) <= IP_RUNS_PER_DAY ? Number(t) : IP_RUNS_PER_DAY;
}
