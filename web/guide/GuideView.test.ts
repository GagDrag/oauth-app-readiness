import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { claimsOf, Guide, type Status } from '../../shared/guide';
import { toAgentBrief } from '../lib/brief';
import { NOT_IN_COMPOSIO, RECONNECT, shareText } from '../lib/labels';
import { toMarkdown } from '../lib/markdown';
import { claim, testGuide } from '../lib/test-guide';
import GuideView from './GuideView';

const html = (g: Guide) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(GuideView, { guide: g })));
const withStatus = (composio_status: Status) => Guide.parse({ ...testGuide, meta: { ...testGuide.meta, composio_status } });
/** The test guide with its first `confirmed` claims confirmed, the next `unreachable` not re-checkable, the rest pending. */
const verified = (confirmed: number, unreachable: number) => {
  const g = structuredClone(testGuide);
  const sourced = claimsOf(g).filter(({ claim: c }) => c.sources.some((s) => s.url.startsWith('http')));
  sourced.forEach(({ claim: c }, i) => (c.verify = i < confirmed ? 'confirmed' : i < confirmed + unreachable ? 'unreachable' : 'pending'));
  return g;
};

describe('the verified share names the claims the verifier could not re-check', () => {
  it('adds the count when there are any, and keeps "N of M claims confirmed" first', () => {
    const g = verified(1, 3);
    const text = shareText(g);
    expect(text).toMatch(/^1 of \d+ claims confirmed, 3 could not be re-checked$/);
    expect(html(g)).toContain(text);
    expect(toMarkdown(g).split('\n')[2]).toContain(`· ${text} ·`);
    expect(toAgentBrief(g)).toContain(text);
  });

  it('says nothing more when every claim was reached', () => {
    expect(shareText(verified(2, 0))).toMatch(/^2 of \d+ claims confirmed$/);
  });
});

describe('a stage card shows its time text only when it adds to the band', () => {
  const stageTimes = (g: Guide) => [...html(g).matchAll(/<span class="clamp stage-time">([^<]*)<\/span>/g)].map((m) => m[1]);
  const unknown = (text: string) => {
    const g = structuredClone(testGuide);
    g.body.tracks[0].stages.own_account = { band: 'unknown', time: claim(text), conditions: [] };
    return g;
  };

  it('hides "unknown" under Unknown', () => {
    expect(stageTimes(unknown('unknown'))).toEqual(['No limited stage.', 'A few days of review.']);
    expect(stageTimes(unknown('Unknown.'))).toHaveLength(2);
  });

  it('keeps a time text that says more', () => {
    expect(stageTimes(unknown('The docs give no time.'))[0]).toBe('The docs give no time.');
    expect(stageTimes(testGuide)).toEqual(['About 5 minutes.', 'No limited stage.', 'A few days of review.']);
  });
});

describe('the reconnect line and the not-in-Composio sentence', () => {
  const count = (s: string, part: string) => s.split(part).length - 1;

  it('shows the reconnect line only for a managed app, in the card and the Composio section', () => {
    for (const s of ['managed', 'managed_caveat'] as const) {
      expect(count(html(withStatus(s)), RECONNECT), s).toBe(2);
      expect(toMarkdown(withStatus(s)), s).toContain(RECONNECT);
    }
    for (const s of ['own_app_needed', 'no_app', 'not_in_composio'] as const) {
      expect(html(withStatus(s)), s).not.toContain(RECONNECT);
      expect(toMarkdown(withStatus(s)), s).not.toContain(RECONNECT);
    }
  });

  it('gives an app not in Composio one sentence in place of Today, Move when and Own OAuth app', () => {
    const page = html(withStatus('not_in_composio'));
    expect(count(page, NOT_IN_COMPOSIO.replace("'", '&#x27;'))).toBe(2);
    expect(page).not.toMatch(/Today|Move when|Own OAuth app or managed app/);
    const md = toMarkdown(withStatus('not_in_composio'));
    expect(md).toContain(NOT_IN_COMPOSIO);
    expect(md).not.toMatch(/- Today:|- Move when:/);
    expect(html(withStatus('own_app_needed'))).toContain('Move when');
  });
});
