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

  it('says who built this in the first person, with the five calls, each linked to its record', () => {
    expect(html).toContain('I did, using a team of Claude Code agents. I chose the problem framing, the three stages, the evidence rules, the eval bar and the spend limits, and I decided every product question. Five of those calls:');
    for (const record of ['adr/0001-decision-guide-not-walkthrough.md', 'adr/0004-evidence-levels-and-rules.md', 'measurements/t16-round2.md', 'measurements/t16-round3.md', 'adr/0012-batch-runs-without-the-eval-gate.md'])
      expect(html).toContain(record);
    expect(html).toContain('under the specs I approved, and an independent reviewer agent checked every change before it was merged.');
    expect(html).toMatch(/The specs are in <a [^>]*>docs\/agents\/<\/a>\./);
    expect(html).not.toContain('AI agents researched the providers');
    expect(html).not.toContain('specs I wrote');
  });
});
