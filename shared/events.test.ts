import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RunEvent, parseSse, toSse } from './events';

const lines = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8').split('\n').filter(Boolean);

describe('run events fixture', () => {
  it('every line parses as a RunEvent', () => {
    for (const line of lines) expect(() => RunEvent.parse(JSON.parse(line))).not.toThrow();
  });
  it('is a run for slack of about 40 events ending in guide, verify and done', () => {
    const events = lines.map((l) => RunEvent.parse(JSON.parse(l)));
    expect(events.length).toBeGreaterThanOrEqual(35);
    expect(events[0]).toMatchObject({ type: 'started', slug: 'slack' });
    const types = events.map((e) => e.type);
    expect(types.indexOf('guide')).toBeLessThan(types.indexOf('verify'));
    expect(types.at(-1)).toBe('done');
  });
});

describe('restart event', () => {
  it('parses and round-trips over SSE', () => {
    const e = RunEvent.parse({ type: 'restart', reason: 'Researching again.' });
    expect(parseSse(toSse(e))).toEqual([e]);
    expect(RunEvent.safeParse({ type: 'restart' }).success).toBe(false);
  });
});

describe('SSE', () => {
  it('toSse then parseSse round-trips every event', () => {
    const events = lines.map((l) => RunEvent.parse(JSON.parse(l)));
    const wire = events.map(toSse).join('');
    expect(wire.startsWith('event: started\ndata: ')).toBe(true);
    expect(parseSse(wire)).toEqual(events);
  });
});
