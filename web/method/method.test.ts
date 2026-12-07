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
    expect(html).toContain('The agent does not yet meet our own eval bar, which is stricter than the brief; every run is on <a href="/report">the report</a>.');
    expect(html).not.toContain('fails our own eval');
    expect(html).toContain('The verifier re-checked the claims it could');
    expect(html).not.toContain('No person read it');
  });

  it('says who built this in the owner\'s words', () => {
    expect(html).toContain(
      'I designed and ran this project. I chose the problem framing, the evidence levels, the eval bar and the spend limits, and I decided every product question. A team of Claude Code agents did the research, code and checks under written specs I approved, and every change had an independent reviewer agent. The specs are in',
    );
    expect(html).toMatch(/The specs are in <a [^>]*>docs\/agents\/<\/a>\./);
    expect(html).not.toContain('AI agents researched the providers');
  });
});
