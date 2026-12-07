import { describe, expect, it } from 'vitest';
import fixture from '../../shared/fixtures/run-events.sample.jsonl?raw';
import { RunEvent } from '../../shared/events';
import slack from '../../data/guides/slack.json';
import { Guide } from '../../shared/guide';
import { applyEvent, initialState } from './applyEvent';

const events = fixture
  .split('\n')
  .filter(Boolean)
  .map((line) => RunEvent.parse(JSON.parse(line)));
const end = events.reduce(applyEvent, initialState);

describe('applyEvent over the whole slack fixture', () => {
  it('knows the app and its Composio status from the first events', () => {
    const early = events.slice(0, 2).reduce(applyEvent, initialState);
    expect(early.app).toBe('Slack');
    expect(early.composio).toEqual({ status: 'managed_caveat', toolkit: 'slack' });
  });

  it('ends with the guide present and the run done', () => {
    expect(end.guide?.meta.slug).toBe('slack');
    expect(end.done).toMatchObject({ slug: 'slack', verified: { n: 3, m: 12 } });
  });

  it('applies every verify event at its JSON pointer path', () => {
    const body = end.guide!.body;
    expect(body.summary).toMatchObject({ level: 'docs', verify: 'confirmed' });
    expect(body.tracks[0].stages.limited.conditions[0]).toMatchObject({ level: 'unverified', verify: 'downgraded' });
    expect(body.composio.today).toMatchObject({ level: 'docs', verify: 'unreachable' });
  });

  it('does not change the guide object it was given', () => {
    const atGuide = events.findIndex((e) => e.type === 'guide');
    const before = events.slice(0, atGuide + 1).reduce(applyEvent, initialState);
    const verify = events.find((e) => e.type === 'verify' && e.path === '/body/summary')!;
    const after = applyEvent(before, verify);
    expect(after.guide).not.toBe(before.guide);
    expect(before.guide!.body.summary.verify).not.toBe('confirmed');
  });

  it('keeps searches, reads, failed reads, progress, claims and not-found entries in arrival order', () => {
    const kinds = ['search', 'read', 'read_failed', 'progress', 'claim', 'not_found'];
    expect(end.timeline.map((e) => e.type)).toEqual(events.filter((e) => kinds.includes(e.type)).map((e) => e.type));
    expect(end.timeline.find((e) => e.type === 'read_failed')).toMatchObject({ url: 'https://api.slack.com/apps', code: 'url_not_accessible' });
    expect(end.timeline.filter((e) => e.type === 'claim')).toHaveLength(14);
  });

  it('records an error event', () => {
    const s = applyEvent(initialState, { type: 'error', message: 'The run failed.', retryable: true });
    expect(s.error).toEqual({ message: 'The run failed.', retryable: true });
  });
});

describe('applyEvent restart', () => {
  const guide = Guide.parse(slack);
  it('drops the claims, not-found entries and guide of the first attempt and shows the reason', () => {
    let s = applyEvent(initialState, { type: 'started', query: 'slack', slug: 'slack', app: 'Slack' });
    s = applyEvent(s, { type: 'search', query: 'slack oauth review' });
    s = applyEvent(s, { type: 'claim', id: 'c1', section: 'gotchas', text: 'Old claim.', citations: [] });
    s = applyEvent(s, { type: 'not_found', section: 'cost', what: 'Old gap.', checked: [] });
    s = applyEvent(s, { type: 'guide', guide });
    s = applyEvent(s, { type: 'restart', reason: 'The first draft failed a check. Starting again.' });
    expect(s.guide).toBeUndefined();
    expect(s.app).toBe('Slack');
    expect(s.timeline).toEqual([
      { type: 'search', query: 'slack oauth review' },
      { type: 'progress', text: 'The first draft failed a check. Starting again.' },
    ]);
  });
});
