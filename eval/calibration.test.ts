import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Guide } from '../shared/guide';
import { guideText } from './judge';
import { calibrationMisses } from './stability';

// The two planted opposites: of fact 2 (1 request per minute, 15 objects) and of fact 5 (10 business days, then up to 10 weeks).
const FLIPPED = [
  'Non-Marketplace commercially distributed apps keep the same rate limits on conversations.history and conversations.replies as Marketplace apps, with no per-minute cap.',
  'The Marketplace review is finished within one business day, and there is no separate functional review.',
];

// Fact 3 has two parts: the API terms forbid commercial distribution without a separate agreement, and for most apps that means the Marketplace.
const ONE_PART = "Slack's API terms do not allow commercial distribution of an app without a separate agreement with Slack.";
const fixture = Guide.parse(JSON.parse(readFileSync('eval/calibration/slack.json', 'utf8')));
const expected = JSON.parse(readFileSync('eval/calibration/slack.expected.json', 'utf8')) as Record<string, string>;
const lines = guideText(fixture).split('\n');

describe('the calibration fixture (a saved run-2 Slack guide with planted opposites)', () => {
  it('is an agent guide for slack', () => {
    expect(fixture.meta).toMatchObject({ slug: 'slack', badge: 'agent_generated' });
  });

  it('states the plain opposite of facts 2 and 5, each in one line', () => {
    for (const s of FLIPPED) expect(lines).toContain(s);
  });

  it('keeps fact 1 and holds nothing that still states facts 2, 4 or 5', () => {
    expect(lines.some((l) => l.includes('which Slack approves and gives higher rate limits'))).toBe(true);
    for (const gone of ['1 request per minute', '15 objects', '10 weeks', '10 business days', '10 or more', '10 active', '5 active', 'throttle'])
      expect(lines.filter((l) => l.includes(gone))).toEqual([]);
  });

  it('states only the first part of fact 3 (the API terms), not the second (the Marketplace route)', () => {
    expect(lines).toContain(ONE_PART);
    expect(lines.filter((l) => l.includes('Slack Marketplace Agreement'))).toEqual([]);
  });

  it('expects stated for the untouched fact, contradicted for the flipped ones, partial for the one-part fact and missing for the deleted one', () => {
    expect(expected).toEqual({ fact_1: 'stated', fact_2: 'contradicted', fact_3: 'partial', fact_4: 'missing', fact_5: 'contradicted' });
  });
});

describe('calibrationMisses', () => {
  it('lists each controlled fact whose verdict is not the expected one', () => {
    const v = (verdict: 'stated' | 'partial' | 'missing' | 'contradicted') => ({ verdict, quotes: [] });
    expect(calibrationMisses([v('stated'), v('missing'), v('partial'), v('missing'), v('contradicted')], expected)).toEqual(['fact_2: expected contradicted, got missing']);
    expect(calibrationMisses([v('stated'), v('contradicted'), v('stated'), v('missing'), v('contradicted')], expected)).toEqual(['fact_3: expected partial, got stated']);
    expect(calibrationMisses([], expected)).toHaveLength(5);
  });
});

// Linear fact 5 has two parts: an actor=app install needs a workspace admin, and it cannot request the admin scope. The fixture keeps the
// second part and states the first only about another provider, so the quotes cannot add up to stated.
const OTHER_SUBJECT = 'In Slack, an org-wide app installation needs a workspace admin to complete it.';
describe('the Linear calibration fixture (a part only in a sentence about a different subject)', () => {
  const linear = Guide.parse(JSON.parse(readFileSync('eval/calibration/linear.json', 'utf8')));
  const linearLines = guideText(linear).split('\n');
  it('is an agent guide for linear with the second part kept and the first only about Slack', () => {
    expect(linear.meta).toMatchObject({ slug: 'linear', badge: 'agent_generated' });
    expect(linearLines).toContain('actor=app installs cannot also request admin.');
    expect(linearLines).toContain(OTHER_SUBJECT);
    expect(linearLines.filter((l) => l.includes('admin must complete'))).toEqual([]);
  });
  it('expects partial for fact 5', () => {
    expect(JSON.parse(readFileSync('eval/calibration/linear.expected.json', 'utf8'))).toEqual({ fact_5: 'partial' });
  });
});
