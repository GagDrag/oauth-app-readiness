import { describe, expect, it } from 'vitest';
import { normalise } from './slug';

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
