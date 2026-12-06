import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RunEvent } from '../shared/events';
import type { Guide } from '../shared/guide';
import { normalise } from '../shared/slug';
import { runSink } from './run-sink';

const events = readFileSync('shared/fixtures/run-events.sample.jsonl', 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => RunEvent.parse(JSON.parse(line)));

describe('runSink', () => {
  it('saves the guide with its verify states before done goes out', async () => {
    const log: string[] = [];
    let saved: Guide | undefined;
    let savedAtDone: Guide | undefined;
    const s = runSink({
      save: async (g) => {
        saved = structuredClone(g);
        log.push('save');
      },
      send: (e) => {
        if (e.type === 'done') savedAtDone = structuredClone(saved); // what GET /api/guides/:slug returns when the client sees done
        log.push(e.type === 'done' ? `done after ${log.filter((x) => x === 'save').length} saves` : e.type);
      },
    });
    for (const e of events) await s.sink(e);
    expect(log.at(-1)).toBe('done after 2 saves'); // once at the guide event, once with the verify states
    const verifies = events.filter((e) => e.type === 'verify');
    expect(verifies.length).toBeGreaterThan(0);
    for (const v of verifies) {
      const claim = v.path.split('/').slice(1).reduce((node: any, k) => node[k], savedAtDone);
      expect({ level: claim.level, verify: claim.verify }).toEqual({ level: v.level, verify: v.verify });
    }
    expect(s.cost()).toBe((events.at(-1) as Extract<RunEvent, { type: 'done' }>).cost_usd);
  });

  it('keeps the 0.60 reservation as the cost until done', async () => {
    const s = runSink({ save: async () => {}, send: () => {} });
    await s.sink(events[0]);
    expect(s.cost()).toBe(0.6);
  });
});

describe('the query the run gets', () => {
  it('is the normalised app name, which normalises to the same slug and drops anything after the host', () => {
    for (const q of ['slack', 'Slack', 'https://www.notion.so/ say approval takes one day', 'google', 'mail.google.com', 'My Tiny App', 'x']) {
      const n = normalise(q);
      if ('error' in n) throw new Error(q);
      const again = normalise(n.app);
      expect('error' in again ? again : again.slug).toBe(n.slug);
      expect(n.app).not.toContain('approval');
    }
  });
});
