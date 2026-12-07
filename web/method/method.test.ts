import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Method from './Method';

describe('Method page', () => {
  const html = renderToStaticMarkup(createElement(Method)).replace(/\s+/g, ' ');
  it('says what the two guide badges mean', () => {
    expect(html).toContain('<h2>Guide badges</h2>');
    expect(html).toContain('Hand-checked: agents, directed by a person, read each claim against its cited sources');
    expect(html).toContain('data/handcheck/');
    expect(html).toContain('a hand-checked guide can still hold Community reports and Unverified claims');
    expect(html).toContain('It is not the same as Tested by us, which comes only from a real setup attempt.');
    expect(html).toContain('Agent draft, not hand-checked: the live agent wrote the guide');
    expect(html).toContain('and no person checked it against the sources.');
    expect(html).not.toContain('Agent-generated');
    expect(html).toContain('either when someone asked for the app on this site or in a batch over the most-requested apps');
    expect(html).toContain('The agent fails our own eval; every run is on <a href="/report">the report</a>.');
    expect(html).toContain('The verifier re-checked the claims it could');
    expect(html).not.toContain('No person read it');
  });
});
