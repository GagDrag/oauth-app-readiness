// eval/results/agents.json names the agent of every result file, so the result files themselves are never edited.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Agent } from './history';

const DIR = 'eval/results';
const agents = JSON.parse(readFileSync(`${DIR}/agents.json`, 'utf8')) as Agent[];
const results = readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'agents.json').sort();
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const hasMain = (() => {
  try {
    return !!git('rev-parse', '--verify', 'origin/main');
  } catch {
    return false;
  }
})();

describe('eval/results/agents.json', () => {
  it('has one entry for every result file, and none for a file that is not there', () => {
    expect(agents.map((a) => a.file).sort()).toEqual(results);
    for (const a of agents) expect(a).toMatchObject({ agent: expect.stringMatching(/\S/), commit: expect.stringMatching(/^[0-9a-f]{7,40}$/), live: expect.any(Boolean) });
  });

  // One git call for all files, not two per file: per-file calls passed 5 s under a loaded full run.
  it.skipIf(!hasMain)('result files that exist on main are identical to main\'s', { timeout: 30_000 }, () => {
    const onMain = new Set(git('ls-tree', '--name-only', 'origin/main', `${DIR}/`).split('\n'));
    const shared = results.map((f) => `${DIR}/${f}`).filter((p) => onMain.has(p));
    expect(shared.length).toBeGreaterThan(0);
    expect(git('diff', '--name-only', 'origin/main', '--', ...shared)).toBe('');
  });
});
