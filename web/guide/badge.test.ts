import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { toMarkdown } from '../lib/markdown';
import { testGuide } from '../lib/test-guide';
import GuideView from './GuideView';

// The badge text, written out here so a hard-coded or shortened label in either place fails.
const draft = { ...testGuide, meta: { ...testGuide.meta, badge: 'agent_generated' as const } };
const hand = { ...testGuide, meta: { ...testGuide.meta, badge: 'hand_checked' as const } };
const chip = (g: typeof testGuide) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(GuideView, { guide: g }))).match(/<span class="chip badge[^"]*">([^<]*)<\/span>/)?.[1];
const badgeLine = (g: typeof testGuide) => toMarkdown(g).split('\n')[2];

describe('the guide badge carries the full label', () => {
  it('in the Markdown export, on the line under the title', () => {
    expect(badgeLine(draft)).toMatch(/^Agent draft, not hand-checked · \d+ of \d+ claims confirmed · checked /);
    expect(badgeLine(hand)).toMatch(/^Hand-checked · /);
  });

  it('on the guide page chip', () => {
    expect(chip(draft)).toBe('Agent draft, not hand-checked');
    expect(chip(hand)).toBe('Hand-checked');
  });
});
