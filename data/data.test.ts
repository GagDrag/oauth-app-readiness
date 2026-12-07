import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Guide } from '../shared/guide';
import { Report } from '../shared/report';

const dir = 'data/guides';
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

describe('data/guides', () => {
  it('has at least one guide', () => expect(files.length).toBeGreaterThan(0));
  it.each(files)('%s passes Guide and its slug matches the file name', (f) => {
    const g = Guide.parse(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));
    expect(g.meta.slug).toBe(f.replace(/\.json$/, ''));
  });
});

describe('data/report.json', () => {
  it('passes Report', () => {
    expect(() => Report.parse(JSON.parse(readFileSync('data/report.json', 'utf8')))).not.toThrow();
  });
  it('never holds a --fake eval run', () => {
    expect(Report.parse(JSON.parse(readFileSync('data/report.json', 'utf8'))).eval_run?.fake).not.toBe(true);
  });
});
