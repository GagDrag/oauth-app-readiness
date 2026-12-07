import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { claimsOf } from '../../shared/guide';
import { firstSentence, officialSites, quoteText } from './text';

describe('officialSites', () => {
  it('lists the official domains on one line', () => {
    expect(officialSites(['api.slack.com', 'slack.com'])).toBe('Official sites for this guide: api.slack.com, slack.com');
  });
  it('is empty when there are none', () => {
    expect(officialSites([])).toBe('');
  });
});

describe('firstSentence', () => {
  it('takes the first whole sentence when it fits, else nothing', () => {
    expect(firstSentence('Review takes weeks. Then it is done.', 40)).toBe('Review takes weeks.');
    expect(firstSentence('Review takes weeks. Then it is done.', 10)).toBe('');
    expect(firstSentence('One sentence, no stop', 40)).toBe('One sentence, no stop');
  });
  it('does not end a sentence inside a number, a URL or a lower-case abbreviation', () => {
    expect(firstSentence('Use v1.2 of api.example.com now. Next.', 80)).toBe('Use v1.2 of api.example.com now.');
    expect(firstSentence('U.S. law applies here. Next.', 80)).toBe('U.S. law applies here.');
  });
});

describe('quoteText', () => {
  it.each([
    ['- [ ] *Entry point* text is clear with no spelling errors', 'Entry point text is clear with no spelling errors'],
    ['** Select **Create Version** to generate an **App Version Key**.\n\n', 'Select Create Version to generate an App Version Key.'],
    ['## Distributing\n\nSee [/create/oauth](https://airtable.com/create/oauth).', 'Distributing See /create/oauth.'],
    ['Click Install. ![button](img/install-app-button.png) install-app-button.png Done.', 'Click Install. Done.'],
    ['> ### Locked In [](#locked-in)\n>\n> Edit the scopes.', 'Locked In Edit the scopes.'],
    ['[Docs](https://x.io/logo.svg)](https://x.io/) Leave `redirect_uri` as is; snake_case_name stays.', 'Docs Leave redirect_uri as is; snake_case_name stays.'],
    ['[Home](https://a.io/)[Get Started](https://a.io/s)[API](https://a.io/r)', 'Home Get Started API'],
    ['Open /oauth/authorize?client_id=___&state=___', 'Open /oauth/authorize?client_id=___&state=___'],
    // A lower-case single word in __ __ reads as a code name (__main__), so it stays; bold with a capital or a space goes.
    ['A __bold words__ and _italic_ one.', 'A bold words and italic one.'],
    ['A __bold__ word.', 'A __bold__ word.'],
    ['if __name__ == "__main__":', 'if __name__ == "__main__":'],
    ['Call __init__(self) first.', 'Call __init__(self) first.'],
    ['__Note__: keep it.', 'Note: keep it.'],
  ])('%j -> %j', (q, shown) => expect(quoteText(q)).toBe(shown));

  // Display only: the stored quote is what the verifier matches on the page, so cleaning never touches it.
  it('leaves no Markdown marks or image file names in any stored quote', () => {
    const dirs = ['data/guides', 'data/batch/guides'];
    const files = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => `${d}/${f}`)).concat('agent/fixtures/guide-procore-live.json');
    const shown = files.flatMap((f) => claimsOf(JSON.parse(readFileSync(f, 'utf8'))).flatMap(({ claim }) => claim.sources.map((s) => quoteText(s.quote))));
    expect(shown.length).toBeGreaterThan(4000);
    expect(shown.filter((q) => /\*\*|\]\(|\[[ xX]\]|(^|\s)#{2,6}\s|\.(png|jpe?g|gif|webp)\b/i.test(q))).toEqual([]);
  });
});
