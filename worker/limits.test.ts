import { describe, expect, it } from 'vitest';
import { capUsd, decide } from './limits';

const now = Date.parse('2026-12-06T12:00:00Z');
const ago = (ms: number) => new Date(now - ms).toISOString();
const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const base = { cachedGuide: null, runningRow: null, runsTodayForIp: 0, spentTodayUsd: 0, capUsd: 10, reserveUsd: 0.6, now };

describe('decide', () => {
  it('serves a fresh agent-generated guide from the cache', () => {
    expect(decide({ ...base, cachedGuide: { badge: 'agent_generated', status: 'ready', updated_at: ago(29 * DAY) } })).toBe('cached');
  });
  it('regenerates a guide older than 30 days', () => {
    expect(decide({ ...base, cachedGuide: { badge: 'agent_generated', status: 'ready', updated_at: ago(31 * DAY) } })).toBe('go');
  });
  it('serves a hand-checked guide at any age', () => {
    expect(decide({ ...base, cachedGuide: { badge: 'hand_checked', status: 'ready', updated_at: ago(400 * DAY) } })).toBe('cached');
  });
  it('does not serve a guide row that is not ready', () => {
    expect(decide({ ...base, cachedGuide: { badge: 'agent_generated', status: 'failed', updated_at: ago(MIN) } })).toBe('go');
  });
  it('reports a run started 5 minutes ago as running', () => {
    expect(decide({ ...base, runningRow: { started_at: ago(5 * MIN) } })).toBe('running');
  });
  it('treats a run started 11 minutes ago as lost', () => {
    expect(decide({ ...base, runningRow: { started_at: ago(11 * MIN) } })).toBe('go');
  });
  it('limits an IP to 10 new guides a day', () => {
    expect(decide({ ...base, runsTodayForIp: 9 })).toBe('go');
    expect(decide({ ...base, runsTodayForIp: 10 })).toBe('ip_limited');
  });
  it('pauses when the reservation would cross the daily cap', () => {
    expect(decide({ ...base, spentTodayUsd: 9.4 })).toBe('go');
    expect(decide({ ...base, spentTodayUsd: 9.5 })).toBe('paused');
  });
  it('checks in spec order: cache, running, IP, cap', () => {
    const all = { ...base, runningRow: { started_at: ago(MIN) }, runsTodayForIp: 10, spentTodayUsd: 10 };
    expect(decide({ ...all, cachedGuide: { badge: 'hand_checked', status: 'ready', updated_at: ago(MIN) } })).toBe('cached');
    expect(decide(all)).toBe('running');
    expect(decide({ ...all, runningRow: null })).toBe('ip_limited');
  });
});

describe('capUsd', () => {
  it('defaults to 10 when the env var is missing or not a number', () => {
    expect(capUsd(undefined)).toBe(10);
    expect(capUsd('')).toBe(10);
    expect(capUsd('lots')).toBe(10);
  });
  it('reads the env var', () => {
    expect(capUsd('0.01')).toBe(0.01);
  });
});
