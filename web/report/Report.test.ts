import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import Report from './Report';
import { WHY_NOT_MET } from './summary';

// The page as it renders from data/report.json: the newest run is eval run 5, 7 December 2026.
const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Report))).replace(/\s+/g, ' ');
const lead = html.match(/<section class="lead"[\s\S]*?<\/section>/)![0];
const row = (check: string) => html.match(new RegExp(`<tr><th scope="row">${check}</th>.*?</tr>`))![0];

describe('/report lead box', () => {
  it('leads with the checks cleared, then both misses with their numbers', () => {
    expect(lead).toContain(
      'The newest run cleared 7 of the 9 checks of my own bar (78%). The two it missed: key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed.',
    );
    expect(lead.indexOf('The bar is my own.')).toBeLessThan(lead.indexOf('The newest run cleared'));
    expect(lead).not.toMatch(/\bfail/i);
  });
  it('says why the bar is not fully met yet, under the line on the bar', () => {
    expect(lead).toContain(`Why the bar is not fully met yet.</strong> ${WHY_NOT_MET.replace(/"/g, '&quot;').replace(/'/g, '&#x27;')}`);
    expect(lead.indexOf('The newest run cleared')).toBeLessThan(lead.indexOf('Why the bar is not fully met yet.'));
  });
  it('heads the newest run with the checks cleared, in normal weight, not a Fail verdict', () => {
    const head = html.match(/<p class="headline">.*?<\/p>/)![0];
    expect(head).toMatch(/^<p class="headline">7 of 9 checks cleared, 2 missed/);
    expect(head).not.toContain('<strong');
    expect(head).not.toMatch(/\bFail\b/);
  });
  it('keeps Fail in the per-check table for the two missed checks, and Pass for the rest', () => {
    expect(row('Key facts stated')).toContain('✗ Fail');
    expect(row('Stage bands agree')).toContain('✗ Fail');
    expect(row('Difficulty exact')).toContain('✓ Pass');
    expect(html.match(/<td class="verdict-false">✗ Fail<\/td>/g)!.length).toBeGreaterThanOrEqual(2);
  });
});
