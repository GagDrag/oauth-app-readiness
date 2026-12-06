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

  it.each([['a'.repeat(101)], ['<script>'], [''], ['   ']])('rejects %s', (query) => {
    expect(normalise(query)).toHaveProperty('error');
  });
});
