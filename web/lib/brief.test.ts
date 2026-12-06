import { describe, expect, it } from 'vitest';
import github from '../../data/guides/github.json';
import { Guide } from '../../shared/guide';
import { toAgentBrief } from './brief';

const guide = Guide.parse(github);
const brief = toAgentBrief(guide);

describe('toAgentBrief on the GitHub guide', () => {
  it('lists every step in guide order, agent steps as work and the rest as stops', () => {
    const lines = brief.split('\n').filter((l) => /^\d+\. /.test(l));
    expect(lines).toHaveLength(7);
    expect(lines[0]).toMatch(/^1\. STOP: ask the human to pick the owner: your personal account/);
    expect(lines[1]).toMatch(/^2\. In Developer settings, create a new OAuth App/);
    expect(lines[2]).toMatch(/^3\. Leave "Expire user access tokens" on/);
    expect(lines[3]).toMatch(/^4\. STOP: ask the human to generate a client secret/);
    expect(lines[4]).toMatch(/^5\. In Composio, create a GitHub auth config/);
    expect(lines[5]).toMatch(/^6\. STOP: ask the human to connect a test account/);
    expect(lines[6]).toMatch(/^7\. STOP: wait for this: For each customer organization, a member requests access/);
  });

  it('tells the agent to copy the redirect URI the auth config shows', () => {
    expect(brief).toMatch(/redirect URI/i);
    expect(brief).toMatch(/copy .*exactly as the Composio auth config shows it/i);
  });

  it('names the app and the guide it came from', () => {
    expect(brief).toContain('GitHub');
    expect(brief).toContain('/g/github');
  });
});
