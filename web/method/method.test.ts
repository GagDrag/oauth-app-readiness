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
    expect(html).toContain('Tested by us: I did it, with an agent I directed, during one of my logged setup attempts, at GitHub, Google and Slack.');
    expect(html).toContain('Agent draft, not hand-checked: the live agent wrote the guide');
    expect(html).toContain('and no person checked it against the sources.');
    expect(html).not.toContain('Agent-generated');
    expect(html).toContain('either when someone asked for the app on this site or in a batch over the most-requested apps');
    expect(html).toContain('The newest run of the agent cleared 7 of the 9 checks of my own eval bar (78%), which is stricter than the brief; it missed key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed. Every run is on <a href="/report">the report</a>.');
    expect(html).not.toContain('does not yet meet');
    expect(html).not.toContain('fails our own eval');
    expect(html).toContain('The verifier re-checked the claims it could');
    expect(html).not.toContain('No person read it');
  });

  it('says who built this in the owner\'s words, with the five calls, each linked to its record', () => {
    expect(html).toContain('I designed and ran this project. I chose the problem framing, the evidence levels, the eval bar and the spend limits, and I decided the product questions that changed the result.');
    expect(html).toContain('brief from my instructions and ruled on smaller questions, and one of its rulings was wrong');
    expect(html).toContain('Most merged pull requests had an independent reviewer agent; the rest were test-merged only, and the README names the main ones.');
    expect(html).toContain('The agent briefs and tickets are kept out of the repo for length and are available on request.');
    expect(html).not.toContain('docs/agents');
    for (const record of ['how-i-used-agents.md', 'adr/0001-decision-guide-not-walkthrough.md', 'adr/0004-evidence-levels-and-rules.md', 'measurements/t16-round2.md', 'measurements/t16-round3.md', 'adr/0012-batch-runs-without-the-eval-gate.md', 'research/composio-auth.md'])
      expect(html).toContain(record);
    expect(html).toContain('agents built and measured both and recommended against shipping them, and I agreed');
    expect(html).not.toContain('{');
    expect(html).not.toMatch(/#\d/); // no pull-request numbers on the site
  });
});
