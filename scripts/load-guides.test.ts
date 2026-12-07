import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import agentGuide from '../eval/results/2026-12-06-3-guides/github.json';
import { Guide, verifiedShare } from '../shared/guide';
import { statementFor } from './load-guides';

const handChecked = new Set(['github', 'gmail']);
const now = '2026-12-07T00:00:00.000Z';
const github = readFileSync('data/guides/github.json', 'utf8');
const agentAs = (slug: string, badge = 'agent_generated', checked_on = agentGuide.meta.checked_on) =>
  JSON.stringify({ ...agentGuide, meta: { ...agentGuide.meta, slug, app: slug, toolkit: slug, badge, checked_on } });
const batch = (slug: string, text = agentAs(slug)) => statementFor('data/batch/guides', slug + '.json', text, handChecked, now, true);

function db() {
  const d = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) d.exec(readFileSync('migrations/' + f, 'utf8'));
  return d;
}
const row = (d: DatabaseSync, slug: string) => d.prepare("SELECT badge, json_extract(json, '$.meta.app') AS app FROM guides WHERE slug = ?").get(slug);

describe('statementFor', () => {
  it('refuses a batch file that has a hand-checked slug or is not an agent guide', () => {
    expect(() => batch('github')).toThrow('must not share a slug');
    expect(() => batch('asana', agentAs('asana', 'hand_checked'))).toThrow('must be agent_generated');
  });

  it('replaces an existing agent guide with the batch file', () => {
    const d = db();
    d.exec(batch('asana'));
    d.exec("UPDATE guides SET json = json_set(json, '$.meta.app', 'old live run', '$.meta.checked_on', '2026-12-01') WHERE slug = 'asana'"); // a live run's older row
    d.exec(batch('asana'));
    expect(row(d, 'asana')).toMatchObject({ badge: 'agent_generated', app: 'asana' });
  });

  it('never lets an agent guide replace a hand-checked row in the database', () => {
    const d = db();
    d.exec(statementFor('data/guides', 'github.json', github, handChecked, now, false));
    d.exec(statementFor('data/guides', 'github.json', agentAs('github'), handChecked, now, false)); // even outside the batch folder
    expect(row(d, 'github')).toMatchObject({ badge: 'hand_checked', app: 'GitHub' });
  });

  it('writes nothing for an unchanged file, so updated_at holds', () => {
    const d = db();
    d.exec(batch('asana'));
    d.exec(statementFor('data/guides', 'github.json', github, handChecked, now, false));
    const later = (s: string) => s.replaceAll(now, '2026-12-08T00:00:00.000Z');
    expect(d.prepare(later(batch('asana')).slice(0, -1)).run().changes).toBe(0);
    expect(d.prepare(later(statementFor('data/guides', 'github.json', github, handChecked, now, false)).slice(0, -1)).run().changes).toBe(0);
    expect(d.prepare("SELECT updated_at FROM guides WHERE slug = 'asana'").get()).toEqual({ updated_at: now });
  });

  it('never lets an older batch file replace a newer agent row', () => {
    const d = db();
    d.exec(batch('asana', agentAs('asana', 'agent_generated', '2026-12-20'))); // a live run after the batch
    d.exec(batch('asana', agentAs('asana', 'agent_generated', '2026-12-07')));
    expect(d.prepare("SELECT json_extract(json, '$.meta.checked_on') AS on_ FROM guides WHERE slug = 'asana'").get()).toEqual({ on_: '2026-12-20' });
  });

  it('fills the index columns of an agent row from the batch file and leaves a hand-checked row untouched (migration 0003)', () => {
    const d = db();
    const cols = (slug: string) => d.prepare('SELECT app, badge, difficulty, composio_status, n, m, checked_on, updated_at FROM guides WHERE slug = ?').get(slug);
    d.exec(statementFor('data/guides', 'github.json', github, handChecked, now, false));
    d.exec(batch('asana', agentAs('asana', 'agent_generated', '2026-12-01'))); // the row a live run left
    const handBefore = cols('github');

    const file = { ...JSON.parse(agentAs('asana', 'agent_generated', '2026-12-08')), meta: { ...JSON.parse(agentAs('asana')).meta, app: 'Asana', checked_on: '2026-12-08' } };
    d.exec(batch('asana', JSON.stringify(file)).replaceAll(now, '2026-12-08T00:00:00.000Z'));
    d.exec(statementFor('data/guides', 'github.json', github, handChecked, '2026-12-08T00:00:00.000Z', false)); // the same load re-reads the hand-checked file

    const g = Guide.parse(file);
    const share = verifiedShare(g);
    expect(cols('asana')).toEqual({
      app: 'Asana',
      badge: 'agent_generated',
      difficulty: g.body.tracks[0].difficulty,
      composio_status: g.meta.composio_status,
      n: share.n,
      m: share.m,
      checked_on: '2026-12-08',
      updated_at: '2026-12-08T00:00:00.000Z',
    });
    expect(cols('github')).toEqual(handBefore);
  });
});
