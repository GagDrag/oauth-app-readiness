import { describe, expect, it } from 'vitest';
import { LineParser, type Parsed } from './parse';

const q = (url: string, cited_text = 'quote') => ({ url, cited_text });

function run(blocks: [string, { url: string; cited_text: string }[]][], quotes = false) {
  const p = new LineParser(0, quotes);
  const out: Parsed[] = [];
  for (const [text, cites] of blocks) out.push(...p.push(text, cites));
  out.push(...p.end());
  return { out, p };
}

/** The second attempt's parser (T27): lines carry a source URL and an exact quote. */
const runQ = (blocks: [string, { url: string; cited_text: string }[]][]) => run(blocks, true);

describe('LineParser', () => {
  it('parses C, NF and DOMAINS lines', () => {
    const { out } = run([
      [
        'C|own_account|You can install the app in your own workspace.\n' +
          'NF|cost|Price of a Marketplace listing|https://slack.com/a, https://slack.com/b\n' +
          'DOMAINS|slack.com, https://docs.slack.dev/, www.api.slack.com\n',
        [],
      ],
    ]);
    expect(out).toEqual([
      { type: 'claim', row: { id: 'c1', section: 'own_account', text: 'You can install the app in your own workspace.', citations: [] } },
      { type: 'not_found', section: 'cost', what: 'Price of a Marketplace listing', checked: ['https://slack.com/a', 'https://slack.com/b'] },
      { type: 'domains', hosts: ['slack.com', 'docs.slack.dev', 'api.slack.com'] },
    ]);
  });

  it('joins a claim split across two text blocks and keeps both blocks citations', () => {
    const { out } = run([
      ['C|limited|Unlisted apps ', []],
      ['are rate limited on history reads.', [q('https://docs.slack.dev/changelog', 'rate limits')]],
      ['\nC|listing|Second claim.', [q('https://slack.com/marketplace')]],
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({
      type: 'claim',
      row: { id: 'c1', section: 'limited', text: 'Unlisted apps are rate limited on history reads.', citations: [q('https://docs.slack.dev/changelog', 'rate limits')] },
    });
    expect(out[1]).toMatchObject({ type: 'claim', row: { id: 'c2', text: 'Second claim.', citations: [q('https://slack.com/marketplace')] } });
  });

  it('attaches citations to the line they belong to, not the neighbours', () => {
    const { out } = run([
      ['C|gotchas|First.\nC|gotchas|', []],
      ['Second is cited.', [q('https://a.com/x')]],
      ['\nC|gotchas|Third.\n', []],
    ]);
    const rows = out.map((o) => (o.type === 'claim' ? o.row : null));
    expect(rows.map((r) => r?.citations)).toEqual([[], [q('https://a.com/x')], []]);
  });

  it('emits a claim once the next line starts', () => {
    const p = new LineParser();
    expect(p.push('C|cost|Free to register.', [])).toEqual([]);
    expect(p.push('\n', [])).toEqual([]);
    expect(p.push('C|cost|', [])).toHaveLength(1);
  });

  it('attaches a citation-only empty block to the line before it (the shape the API sends)', () => {
    const { out } = run([
      ['C|own_account|First line.', []],
      ['', [q('https://a.com/1')]],
      ['\nC|limited|Second line.\n', []],
      ['', [q('https://a.com/2')]],
      ['C|cost|Third line.', []],
    ]);
    expect(out.map((o) => o.type === 'claim' && o.row.citations)).toEqual([[q('https://a.com/1')], [q('https://a.com/2')], []]);
  });

  it('keeps uncited lines with no citations and dedupes repeated citations', () => {
    const { out } = run([
      ['C|gotchas|Uncited.\n', []],
      ['C|gotchas|Twice ', [q('https://a.com')]],
      ['cited.', [q('https://a.com')]],
    ]);
    expect(out.map((o) => o.type === 'claim' && o.row.citations)).toEqual([[], [q('https://a.com')]]);
  });

  it('drops and counts malformed lines, ignores prose', () => {
    const { out, p } = run([
      [
        'I will now search the docs.\n' +
          'C|gotchas|\n' +
          'C|\n' +
          'NF|cost|No URLs given|\n' +
          'NF|cost|Only a non-URL|see the forum\n' +
          'DOMAINS|\n' +
          'C|gotchas|Good one.\n',
        [],
      ],
    ]);
    expect(out).toEqual([{ type: 'claim', row: { id: 'c1', section: 'gotchas', text: 'Good one.', citations: [] } }]);
    expect(p.dropped).toBe(5);
  });

  it('maps sections outside the allowed list to gotchas and accepts bullets and case', () => {
    const { out } = run([['- C|Pricing|Costs money.\n* c|OWN_ACCOUNT|Works.\n', []]]);
    expect(out.map((o) => o.type === 'claim' && [o.row.section, o.row.text])).toEqual([
      ['gotchas', 'Costs money.'],
      ['own_account', 'Works.'],
    ]);
  });

  it('keeps the claim once when a cited quote of the source follows the finished claim', () => {
    // Shapes seen in recorded runs: the claim, then a cited block that repeats the source sentence, with or without a pipe.
    const cite = q('https://dev.example.com/apps', 'Up to 25 accounts before it is listed.');
    const { out } = run([
      ['C|limited|Up to 25 accounts before it is listed.', []],
      ['Up to 25 accounts before it is listed.', [cite]],
      ['\nC|cost|Plans are a flat monthly fee per app.|', []],
      ['Connections (maximum) | 5 | 50 | 1000', [q('https://dev.example.com/pricing', 'Connections (maximum) | 5 | 50 | 1000')]],
      ['\n', []],
    ]);
    expect(out.map((o) => (o.type === 'claim' ? [o.row.text, o.row.citations.length] : null))).toEqual([
      ['Up to 25 accounts before it is listed.', 1],
      ['Plans are a flat monthly fee per app.', 1],
    ]);
  });

  it("keeps a claim's own second cited sentence and both citations", () => {
    const { out } = run([
      ['C|limited|', []],
      ['Up to 25 accounts before it is listed.', [q('https://dev.example.com/a', 'Up to 25 accounts')]],
      [' Each account must be approved by an admin.', [q('https://dev.example.com/b', 'approved by an admin')]],
      ['\n', []],
    ]);
    expect(out.map((o) => (o.type === 'claim' ? [o.row.text, o.row.citations.length] : null))).toEqual([
      ['Up to 25 accounts before it is listed. Each account must be approved by an admin.', 2],
    ]);
  });

  it.each([
    ['an unfinished line whose next words appeared earlier', [['C|limited|Unlisted apps can be installed by 10 workspaces. Listed apps by', false], [' 10 workspaces.', true]], 'Unlisted apps can be installed by 10 workspaces. Listed apps by 10 workspaces.'],
    ['a label and a pipe, then the cited URL', [['C|composio|Default redirect URI:|', false], ['https://backend.example.com/cb', true]], 'Default redirect URI:|https://backend.example.com/cb'],
    ['a label and a pipe, then the cited fact', [['C|limited|Unlisted apps:|', false], ['up to 10 workspaces before review.', true]], 'Unlisted apps:|up to 10 workspaces before review.'],
    ['an unfinished line, then a cited block with a spaced pipe', [['C|scopes|The app needs', false], [' read | write scopes.', true]], 'The app needs read | write scopes.'],
  ] as [string, [string, boolean][], string][])('keeps the cited text after %s', (_, blocks, text) => {
    const { out } = run([...blocks.map(([t, cited]) => [t, cited ? [q('https://dev.example.com/x')] : []] as [string, { url: string; cited_text: string }[]]), ['\n', []]]);
    expect(out.map((o) => (o.type === 'claim' ? [o.row.text, o.row.citations.length] : null))).toEqual([[text, 1]]);
  });

  it('drops a cited quote that follows the claim after a pipe (a fourth field)', () => {
    const { out } = run([
      ['C|steps|You install the app from the install link.|', []],
      ['Generate an install link and send it to the store owner.', [q('https://dev.example.com/c', 'Generate an install link')]],
      ['\n', []],
    ]);
    expect(out.map((o) => (o.type === 'claim' ? [o.row.text, o.row.citations.length] : null))).toEqual([['You install the app from the install link.', 1]]);
  });

  it('keeps a URL that is the fact itself', () => {
    const { out } = run([['C|composio|Default redirect URI:|https://backend.example.com/callback\n', []]]);
    expect(out[0]).toMatchObject({ type: 'claim', row: { text: 'Default redirect URI:|https://backend.example.com/callback' } });
  });

  it('checks a long list of typed URLs quickly (no backtracking)', () => {
    const urls = Array.from({ length: 24 }, (_, i) => `https://a${i}.example.com/p,https://b${i}.example.com`).join(',');
    const t0 = performance.now();
    run([[`C|cost|Free.|${urls} and more\n`, []]]);
    expect(performance.now() - t0).toBeLessThan(500); // the backtracking regex took minutes here
  });

  it('drops a source URL typed as a last field (it is not a citation)', () => {
    const { out } = run([['C|cost|Registration has a one-time fee.|https://dev.example.com/fees\nC|cost|Free.| https://a.com/x, https://b.com/y\n', []]]);
    expect(out.map((o) => (o.type === 'claim' ? [o.row.text, o.row.citations] : null))).toEqual([
      ['Registration has a one-time fee.', []],
      ['Free.', []],
    ]);
  });

  it('keeps pipes inside the claim text', () => {
    const { out } = run([['C|steps|Pick scopes a|b in the form.', []]]);
    expect(out[0]).toMatchObject({ row: { text: 'Pick scopes a|b in the form.' } });
  });

  it('drops a line cut off mid-way and keeps the finished ones', () => {
    const p = new LineParser();
    const out = [...p.push('C|cost|Free to register.\nC|cost|Slack requires a security rev', []), ...p.cut()];
    expect(out.map((o) => o.type === 'claim' && o.row.text)).toEqual(['Free to register.']);
    expect(p.dropped).toBe(1);
  });

  it('keeps a finished last line on cut', () => {
    const p = new LineParser();
    expect([...p.push('C|cost|Free.\n', []), ...p.cut()]).toHaveLength(1);
    expect(p.dropped).toBe(0);
  });

  it('can continue numbering from an earlier run', () => {
    const p = new LineParser(5);
    expect([...p.push('C|cost|A', []), ...p.end()]).toMatchObject([{ row: { id: 'c6' } }]);
  });

  it('numbers ids c1, c2, ... in order and only counts claims', () => {
    const { out } = run([['C|cost|A\nNF|cost|B|https://x.com\nC|cost|C\nC|cost|D\n', []]]);
    expect(out.flatMap((o) => (o.type === 'claim' ? [o.row.id] : []))).toEqual(['c1', 'c2', 'c3']);
  });
  // T27: the second attempt's line format (from PR #30). The first attempt's parser is unchanged: see the next test.
  describe('quotes mode', () => {
    describe('claim lines glued to prose (T26 review)', () => {
      it('keeps a claim line that runs on from a finished sentence of prose', () => {
        const { out, p } = runQ([['Let me read the official docs.C|composio|The default scopes are openid and profile.|https://docs.composio.dev/t.md|Default scopes: openid, profile\n', []]]);
        expect(out).toEqual([
          {
            type: 'claim',
            row: { id: 'c1', section: 'composio', text: 'The default scopes are openid and profile.', citations: [] },
            quote: { url: 'https://docs.composio.dev/t.md', text: 'Default scopes: openid, profile' },
          },
        ]);
        expect(p.dropped).toBe(0);
      });
  
      it('counts a prose line that still holds a claim tag or a typed source as dropped', () => {
        const { out, p } = runQ([['see belowC|cost|Free.|https://a.com/x|Registration is free for all.\nPlain prose with no tag.\n', []]]);
        expect(out).toEqual([]);
        expect(p.dropped).toBe(1);
      });
    });
  
    it('a quote that is only a URL is the quote, not part of the claim text (redirect URI claims)', () => {
      const { out } = runQ([
        ['C|composio|The default redirect URI is https://backend.composio.dev/api/v3/toolkits/auth/callback.|https://docs.composio.dev/toolkits/linkedin.md|https://backend.composio.dev/api/v3/toolkits/auth/callback\n', []],
      ]);
      expect(out[0]).toMatchObject({
        row: { text: 'The default redirect URI is https://backend.composio.dev/api/v3/toolkits/auth/callback.' },
        quote: { url: 'https://docs.composio.dev/toolkits/linkedin.md', text: 'https://backend.composio.dev/api/v3/toolkits/auth/callback' },
      });
    });
  
    describe('source and quote fields (T26)', () => {
      const claimOf = (line: string) => runQ([[line + '\n', []]]).out[0];
  
      it('reads a source URL and an exact quote after the fact', () => {
        expect(claimOf('C|limited|Unlisted apps are capped.|https://docs.acme.com/limits|Unlisted apps can be installed in up to 10 workspaces.')).toEqual({
          type: 'claim',
          row: { id: 'c1', section: 'limited', text: 'Unlisted apps are capped.', citations: [] },
          quote: { url: 'https://docs.acme.com/limits', text: 'Unlisted apps can be installed in up to 10 workspaces.' },
        });
      });
  
      it('keeps pipes inside the quote (a table row)', () => {
        expect(claimOf('C|limited|The cap is 10.|https://docs.acme.com/t|Workspaces | 10 | 100')).toMatchObject({
          row: { text: 'The cap is 10.' },
          quote: { url: 'https://docs.acme.com/t', text: 'Workspaces | 10 | 100' },
        });
      });
  
      it('a URL that is the fact stays in the text when the source follows it', () => {
        expect(claimOf('C|composio|The default redirect URI is|https://backend.acme.dev/cb|https://docs.composio.dev/t.md|Redirect URI https://backend.acme.dev/cb')).toMatchObject({
          row: { text: 'The default redirect URI is|https://backend.acme.dev/cb' },
          quote: { url: 'https://docs.composio.dev/t.md', text: 'Redirect URI https://backend.acme.dev/cb' },
        });
      });
  
      it('a line without a quote has no quote (old format, or a URL with nothing after it)', () => {
        expect(claimOf('C|cost|Free.')).not.toHaveProperty('quote');
        expect(claimOf('C|cost|Registering is free.|https://acme.com/pricing')).toEqual({
          type: 'claim',
          row: { id: 'c1', section: 'cost', text: 'Registering is free.', citations: [] },
        });
      });
  
      it('a cited block after the source keeps its citation and the line keeps its typed quote', () => {
        const { out } = runQ([
          ['C|cost|Registering is free.|https://acme.com/pricing|', []],
          ['Registration costs nothing.', [q('https://acme.com/pricing', 'Registration costs nothing.')]],
          ['\nC|cost|Next.', []],
        ]);
        expect(out[0]).toMatchObject({ row: { text: 'Registering is free.', citations: [q('https://acme.com/pricing', 'Registration costs nothing.')] } });
      });
    });
  
  });

  it('the first attempt (no quotes mode) parses lines exactly as before: a glued line stays prose, a typed URL is dropped', () => {
    const { out, p } = run([['Let me read the docs.C|composio|Default scopes are openid.|https://docs.composio.dev/t.md|Default scopes: openid, profile\nC|cost|Registering is free.|https://acme.com/pricing\n', []]]);
    expect(out).toEqual([{ type: 'claim', row: { id: 'c1', section: 'cost', text: 'Registering is free.', citations: [] } }]);
    expect(p.dropped).toBe(0);
  });
});
