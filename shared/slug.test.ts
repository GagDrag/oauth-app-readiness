import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import list from '../data/batch/list.json';
import { TOOLKIT_NAMES } from './composio';
import { didYouMean, nearest, normalise } from './slug';

describe('normalise', () => {
  it.each([
    ['Gmail', 'gmail'],
    ['https://www.gmail.com/inbox', 'gmail'],
    ['Google', 'gmail'],
    ['X', 'twitter'],
    ['Confluence', 'jira'],
    ['  github  ', 'github'],
  ])('%s -> %s', (query, slug) => {
    expect(normalise(query)).toMatchObject({ slug, toolkit: slug });
  });

  // x.ai opened the X (Twitter) guide and meta.ai the Instagram guide: an alias names a company, so a host only takes it on that company's own domain.
  it.each([
    ['x.com', 'twitter'],
    ['https://x.com/home', 'twitter'],
    ['twitter.com', 'twitter'],
    ['https://www.instagram.com', 'instagram'],
    ['meta.com', 'instagram'],
    ['facebook.com', 'instagram'],
    ['mail.google.com', 'gmail'],
    ['acme.atlassian.net', 'jira'],
    ['Meta', 'instagram'],
  ])('maps the host or name %s to %s', (query, slug) => {
    expect(normalise(query)).toMatchObject({ slug, toolkit: slug });
  });

  it.each([['x.ai'], ['https://x.ai'], ['meta.ai'], ['https://www.meta.ai/'], ['google.co.uk']])('never maps another domain through an alias, and asks for the name: %s', (query) => {
    expect(normalise(query)).toEqual({ error: "Type the app's name instead of its URL." });
  });

  it('runs xAI and Meta AI typed as names under their own names', () => {
    expect(normalise('xAI')).toEqual({ slug: 'xai', app: 'xAI', toolkit: '' });
    expect(normalise('Meta AI')).toEqual({ slug: 'meta_ai', app: 'Meta AI', toolkit: '' });
  });

  // "https:// slack.com" was read as the name "slack.com" (slug slack_com), which the agent function reads as a host (slack): paid for, then refused at settle.
  it.each([
    ['https:// slack.com', 'slack'],
    ['https://   slack.com', 'slack'],
    ['www. meta.com', 'instagram'],
    ['www.   meta.com', 'instagram'],
    ['https:// x.com', 'twitter'],
    ['https:// www.x.com', 'twitter'],
    ['https:// www. slack.com', 'slack'],
    ['https://   www.   slack.com', 'slack'],
  ])('reads a URL with spaces after the scheme or www. as its host: %s -> %s', (query, slug) => {
    expect(normalise(query)).toMatchObject({ slug, toolkit: slug });
  });

  it.each([['https://\tslack.com'], ['www.\tmeta.com'], ['https://\t\tx.com']])('refuses a tab inside a URL: %s', (query) => {
    expect(normalise(query)).toEqual({ error: 'Use letters, numbers, spaces and URL characters only.' });
  });

  it('keeps an app that is not in Composio, with no toolkit', () => {
    expect(normalise('Acme CRM')).toEqual({ slug: 'acme_crm', app: 'Acme CRM', toolkit: '' });
  });

  it('takes the label before a two-part suffix (co.jp, co.uk, com.au, co.in, com.br)', () => {
    expect(normalise('freee.co.jp')).toMatchObject({ slug: 'freee', app: 'freee' }); // the toolkit list's name
    expect(normalise('https://www.bbc.co.uk/news')).toMatchObject({ slug: 'bbc' });
    expect(normalise('shop.example.com.au')).toMatchObject({ slug: 'example' });
    expect(normalise('https://acme.co.in')).toMatchObject({ slug: 'acme' });
    expect(normalise('loja.example.com.br')).toMatchObject({ slug: 'example' });
  });

  it.each([['localhost'], ['http://localhost:3000'], ['LOCALHOST/x'], ['192.168.10.20'], ['https://10.0.0.1/x'], ['127.0.0.1:8080'], ['localhost.'], ['LOCALHOST.'], ['foo.localhost'], ['https://foo.localhost./x'], ['localhost.localdomain']])('refuses a local host or an IP address: %s', (query) => {
    expect(normalise(query)).toEqual({ error: 'Type an app name or a URL.' });
  });

  it('capitalises a name taken from a host, and only that', () => {
    expect(normalise('https://www.etsy.com')).toEqual({ slug: 'etsy', app: 'Etsy', toolkit: '' });
    expect(normalise('etsy.com/shop')).toMatchObject({ app: 'Etsy' });
    expect(normalise('freee')).toMatchObject({ app: 'freee' }); // typed as a name: kept as typed
    expect(normalise('https://vimeo.com')).toMatchObject({ app: 'Vimeo', toolkit: 'vimeo' }); // the toolkit list's name
  });

  // "G:/basecamp" became the slug "g" and two paid runs (docs/redteam.md, item 9).
  it.each([['a'.repeat(101)], ['<script>'], [''], ['   '], ['G:/basecamp'], ['g'], ['7'], ['https://t.co'], ['1.2.3.4'], ['https://'], ['www.'], ['-'], ['...'], ['/']])('rejects %s', (query) => {
    expect(normalise(query)).toHaveProperty('error');
  });
});

describe('didYouMean', () => {
  const library = ['GitHub', 'Patreon', 'X (Twitter)', 'Twitch'];
  it.each([
    ['Patreoen', 'Patreon'], // the owner's typo of 7 December 2026, which ran and saved a guide under that name
    ['Twich', 'Twitch'],
    ['Githb', 'GitHub'],
    ['Gtihub', 'GitHub'], // a swapped pair
    ['  patreoen ', 'Patreon'],
  ])('%s gives %s', (typed, name) => {
    expect(didYouMean(typed, library)).toBe(name);
  });

  it.each([
    ['Patreon'], // exact: the existing flow opens it
    ['patreon'],
    ['GITHUB'],
    ['Zorblax'], // far from everything
    ['https://www.patreoen.com'], // a URL is left alone
    ['patreoen.com'],
    ['Gma'], // three letters or fewer
    ['Bxo'],
    ['Google'], // an alias the Worker already maps (to Gmail)
    ['<script>'], // text the site refuses keeps its own message
  ])('%s gives nothing', (typed) => {
    expect(didYouMean(typed, library)).toBeUndefined();
  });

  it('prefers the library on a tie, and guesses nothing when the tie stays', () => {
    expect(nearest('Plaix', ['Plaid'], ['Plain'])).toBe('Plaid');
    expect(nearest('Plaix', [], ['Plaid', 'Plain'])).toBeUndefined();
    expect(nearest('Plaix', ['Plaid', 'Plain'], [])).toBeUndefined();
  });

  it('allows one edit up to 11 letters and two from 12', () => {
    expect(nearest('Smartshet', [], ['Smartsheet'])).toBe('Smartsheet');
    expect(nearest('Smartshxxt', [], ['Smartsheet'])).toBeUndefined(); // 2 edits, 10 letters
    expect(nearest('Constnt Contat', [], ['Constant Contact'])).toBe('Constant Contact'); // 2 edits, 15 letters
  });

  // Every known name against all the others: a real app typed exactly must not look like a typo of another. The pairs
  // left are one letter apart and both known, so typing either is an exact match and asks nothing; X (Twitter) and
  // Twitter are one app under the library's name and the toolkit's.
  it('known names do not suggest each other, except the defended pairs', () => {
    const hand = readdirSync('data/guides').map((f) => (JSON.parse(readFileSync('data/guides/' + f, 'utf8')) as { meta: { app: string } }).meta.app);
    const library = [...hand, ...list.map((e) => e.app)]; // flagged as library, as the pages pass them, so the tie-break runs
    const names = [...new Set([...library, ...TOOLKIT_NAMES])];
    const other = (n: string) => (o: string) => o.toLowerCase().replace(/[^a-z0-9]/g, '') !== n.toLowerCase().replace(/[^a-z0-9]/g, '');
    const pairs = names
      .map((n) => [n, nearest(n, library.filter(other(n)), TOOLKIT_NAMES.filter(other(n)))])
      .filter(([, s]) => s)
      .map(([n, s]) => n + ' -> ' + s);
    expect(pairs.sort()).toEqual(['Canva -> Canvas', 'Canvas -> Canva', 'Frameo MCP -> Framer MCP', 'Framer MCP -> Frameo MCP', 'Plaid MCP -> Plain MCP', 'Plain MCP -> Plaid MCP', 'Search1API MCP -> SearchAPI MCP', 'SearchAPI MCP -> Search1API MCP', 'Twitter -> X (Twitter)', 'X (Twitter) -> Twitter']);
  }, 30_000); // every known name against all the others: about 2 s, more on a busy machine
});
