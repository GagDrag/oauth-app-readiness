import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Guide, claimsOf } from '../shared/guide';
import { Report } from '../shared/report';
import { saysNothing, stageTime } from '../web/lib/labels';
import { firstSentence } from '../web/lib/text';

const dir = 'data/guides';
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

describe('data/guides', () => {
  it('has at least one guide', () => expect(files.length).toBeGreaterThan(0));
  it.each(files)('%s passes Guide and its slug matches the file name', (f) => {
    const g = Guide.parse(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
    expect(g.meta.slug).toBe(f.replace(/\.json$/, ''));
  });
  // A tested claim must rest on a real note: the guide's notes are the field-note file, and a #fn quote is that note's own words.
  it.each(files)('%s holds the field notes of data/field-notes and quotes them word for word', (f) => {
    const g = Guide.parse(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
    const file = `data/field-notes/${f}`;
    expect(g.meta.field_notes).toEqual(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []);
    // Newline join: a quote may not run from did into saw.
    const notes = new Map(g.meta.field_notes.map((n) => [`#fn-${n.id}`, `${n.did}\n${n.saw}`]));
    for (const { path, claim } of claimsOf(g))
      for (const s of claim.sources.filter((s) => s.url.startsWith('#fn-'))) {
        expect(notes.has(s.url), `${path} ${s.url} has no note`).toBe(true);
        if (s.quote.trim()) expect(notes.get(s.url), `${path} ${s.url}`).toContain(s.quote);
      }
  });
});

// The owner asked for one short full sentence per stage on the card: a stage whose first sentence does not fit (the card would
// show only "Read it below") carries a card sentence, which Guide checks is a cut of the claim (shared/guide.ts isCut).
it.each(files)('%s gives a card sentence to every stage whose time text does not fit the card', (f) => {
  const g = Guide.parse(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
  for (const t of g.body.tracks)
    for (const [k, s] of Object.entries(t.stages)) {
      const text = stageTime(s.band, s.time.text);
      const first = firstSentence(text, 80);
      if (text && (!first || saysNothing(first, s.band))) expect(s.time.card, `${t.name} ${k}`).toBeTruthy();
    }
});

describe('data/report.json', () => {
  it('passes Report', () => {
    expect(() => Report.parse(JSON.parse(readFileSync('data/report.json', 'utf8')))).not.toThrow();
  });
  it('never holds a --fake eval run', () => {
    expect(Report.parse(JSON.parse(readFileSync('data/report.json', 'utf8'))).eval_run?.fake).not.toBe(true);
  });
});
