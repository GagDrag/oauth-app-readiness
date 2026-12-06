import { describe, expect, it } from 'vitest';
import github from '../../data/guides/github.json';
import long from '../guide/fixtures/long.json';
import { claimsOf, Guide } from '../../shared/guide';
import { toMarkdown } from './markdown';

const guide = Guide.parse(github);
const md = toMarkdown(guide);

describe('toMarkdown on the GitHub guide', () => {
  it('opens with the app and the verdict', () => {
    expect(md.startsWith('# GitHub')).toBe(true);
    expect(md).toContain('Difficulty: Self-serve');
    expect(md).toContain('No fee to reach unlimited use');
  });

  it('gives all three stages with their bands and times', () => {
    expect(md).toContain('Your own account (Minutes): About 5 to 20 minutes');
    expect(md).toContain('Limited outside use (No such stage): No limited stage');
    expect(md).toContain('Unlimited use (Minutes): Any GitHub user can authorize the app');
  });

  it('holds every claim text with its level label', () => {
    for (const { claim } of claimsOf(guide)) {
      const label = { tested: 'Tested by us', docs: 'Docs say', community: 'Community reports', unverified: 'Unverified' }[claim.level];
      expect(md).toContain(`${claim.text} (${label}`);
    }
  });

  it('holds every source URL and every checked URL of a not-found entry', () => {
    for (const { claim } of claimsOf(guide)) for (const s of claim.sources) expect(md).toContain(s.url);
    for (const nf of guide.meta.not_found) for (const url of nf.checked) expect(md).toContain(url);
  });
});

describe('guide text cannot change the Markdown structure', () => {
  it('puts a multi-line claim on one line, so it cannot open a heading', () => {
    const gotchas = [{ ...guide.body.gotchas[0], text: 'First line.\n# Fake heading\n\nMore.' }];
    const out = toMarkdown(Guide.parse({ ...github, body: { ...github.body, gotchas } }));
    expect(out).toContain('- First line. # Fake heading More. (');
    expect(out.split('\n').filter((l) => l.startsWith('# '))).toEqual(['# GitHub']);
  });
});

describe('the stress fixture', () => {
  it('is a valid guide with 4 tracks', () => {
    expect(Guide.parse(long).body.tracks).toHaveLength(4);
  });
});
