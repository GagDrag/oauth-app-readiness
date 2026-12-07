import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Method from './Method';

describe('Method page', () => {
  const html = renderToStaticMarkup(createElement(Method));
  it('says what the two guide badges mean', () => {
    expect(html).toContain('<h2>Guide badges</h2>');
    expect(html).toMatch(/Hand-checked: a person directed a pass/);
    expect(html).toContain('data/handcheck/');
    expect(html).toContain('It is not the same as Tested by us, which comes only from a real setup attempt.');
    expect(html).toMatch(/Agent-generated: the live agent wrote the guide/);
  });
});
