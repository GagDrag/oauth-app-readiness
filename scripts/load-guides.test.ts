import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import agentGuide from '../eval/results/2026-12-06-3-guides/github.json';
import { statementFor } from './load-guides';

const handChecked = new Set(['github', 'gmail']);
const now = '2026-12-07T00:00:00.000Z';
const github = readFileSync('data/guides/github.json', 'utf8');
const agentAs = (slug: string, badge = 'agent_generated') => JSON.stringify({ ...agentGuide, meta: { ...agentGuide.meta, slug, app: slug, toolkit: slug, badge } });

function db() {
  const d = new DatabaseSync(':memory:');
  for (const f of ['0001_init.sql', '0002_guides_json_nullable.sql']) d.exec(readFileSync('migrations/' + f, 'utf8'));
  return d;
}
const row = (d: DatabaseSync, slug: string) => d.prepare("SELECT badge, json_extract(json, '$.meta.app') AS app FROM guides WHERE slug = ?").get(slug);

describe('statementFor', () => {
  it('refuses a batch file that has a hand-checked slug or is not an agent guide', () => {
    expect(() => statementFor('data/batch/guides', 'github.json', agentAs('github'), handChecked, now)).toThrow('must not share a slug');
    expect(() => statementFor('data/batch/guides', 'asana.json', agentAs('asana', 'hand_checked'), handChecked, now)).toThrow('must be agent_generated');
  });

  it('replaces an existing agent guide with the batch file', () => {
    const d = db();
    d.exec(statementFor('data/batch/guides', 'asana.json', agentAs('asana'), handChecked, now));
    d.exec("UPDATE guides SET json = json_set(json, '$.meta.app', 'old live run') WHERE slug = 'asana'"); // the row a live run left
    d.exec(statementFor('data/batch/guides', 'asana.json', agentAs('asana'), handChecked, now));
    expect(row(d, 'asana')).toMatchObject({ badge: 'agent_generated', app: 'asana' });
  });

  it('never lets an agent guide replace a hand-checked row in the database', () => {
    const d = db();
    d.exec(statementFor('data/guides', 'github.json', github, handChecked, now));
    d.exec(statementFor('data/guides', 'github.json', agentAs('github'), handChecked, now)); // even outside the batch folder
    expect(row(d, 'github')).toMatchObject({ badge: 'hand_checked', app: 'GitHub' });
  });
});
