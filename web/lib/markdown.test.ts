import { describe, expect, it } from 'vitest';
import github from '../../data/guides/github.json';
import long from '../guide/fixtures/long.json';
import { claimsOf, Guide } from '../../shared/guide';
import { isSynthesis, NO_CLOSER_TIME, NO_TIME, SUMMARY_LABEL } from './labels';
import { toMarkdown } from './markdown';
import { claim, testGuide, withBody } from './test-guide';

const md = toMarkdown(testGuide);

describe('toMarkdown', () => {
  it('opens with the app and the verdict', () => {
    expect(md.startsWith('# Testapp')).toBe(true);
    expect(md).toContain('Difficulty: Self-serve');
    expect(md).toContain('No fee to reach unlimited use');
  });

  it('gives all three stages with their bands and times', () => {
    expect(md).toContain('Your own account (Minutes): About 5 minutes.');
    expect(md).toContain('Limited outside use (No such stage): No limited stage.');
    expect(md).toContain('Unlimited use (Days): A few days of review.');
  });

  it('prints a band once and says what is missing when the time says nothing more; no step time "unknown"', () => {
    const t = (band: 'unknown' | 'not_applicable' | 'weeks', text: string) => ({ band, time: claim(text), conditions: [] });
    const track = { ...testGuide.body.tracks[0], stages: { own_account: t('unknown', 'unknown'), limited: t('not_applicable', 'unknown'), unlimited: t('weeks', 'Not found.') } };
    const steps = testGuide.body.steps.map((s) => ({ ...s, time: 'unknown' }));
    const out = toMarkdown(withBody({ tracks: [track], steps }));
    expect(out).toContain(`- Your own account (Unknown): ${NO_TIME}\n`); // our sentence, so no level
    expect(out).toContain('- Limited outside use (No such stage).\n');
    expect(out).toContain(`- Unlimited use (Weeks): ${NO_CLOSER_TIME}\n`);
    expect(out).not.toMatch(/\): unknown|unknown:|Not found\./);
    expect(out).toContain('- You must do: Register the app at the provider.');
  });
});

// Every claim and URL of a real guide, whatever its content is today.
describe('toMarkdown on the GitHub guide', () => {
  const guide = Guide.parse(github);
  const out = toMarkdown(guide);

  it('holds every claim text with its level label', () => {
    for (const { claim: c } of claimsOf(guide)) {
      // A summary with no source of its own is labelled as the summary instead of with a level.
      const label = isSynthesis(c) && c === guide.body.summary ? SUMMARY_LABEL : { tested: 'Tested by us', docs: 'Docs say', community: 'Community reports', unverified: 'Unverified' }[c.level];
      expect(out).toContain(`${c.text} (${label}`);
    }
  });

  it('holds every source URL and every checked URL of a not-found entry', () => {
    for (const { claim: c } of claimsOf(guide)) for (const s of c.sources) expect(out).toContain(s.url);
    for (const nf of guide.meta.not_found) for (const url of nf.checked) expect(out).toContain(url);
  });
});

describe('guide text cannot change the Markdown structure', () => {
  it('puts a multi-line claim on one line, so it cannot open a heading', () => {
    const out = toMarkdown(withBody({ gotchas: [claim('First line.\n# Fake heading\n\nMore.')] }));
    expect(out).toContain('- First line. # Fake heading More. (');
    expect(out.split('\n').filter((l) => l.startsWith('# '))).toEqual(['# Testapp']);
  });
});

describe('the stress fixture', () => {
  it('is a valid guide with 4 tracks', () => {
    expect(Guide.parse(long).body.tracks).toHaveLength(4);
  });
});
