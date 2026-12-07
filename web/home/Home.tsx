// Home (spec section 8): one input with Turnstile, the generation status, and the library index with two filters.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import list from '../../data/batch/list.json';
import type { Status } from '../../shared/guide';
import { normalise } from '../../shared/slug';
import { DIFFICULTY_LABEL, STATUS_LABEL } from '../lib/labels';
import Turnstile, { type CheckState } from '../live/Turnstile';
import { typo } from '../../shared/known';
import { filterIndex, libraryMatch, mergeIndex, runsLine, scopeLine, verifiedNote, type GuideRow, type IndexRow, type ListEntry, type RunsLeft } from './index';
import './home.css';

// The three parts of the library, in the order mergeIndex sorts them.
const GROUPS = [
  { badge: 'hand_checked', heading: 'Hand-checked guides' },
  { badge: 'agent_generated', heading: 'Agent drafts, not hand-checked' },
  { badge: null, heading: 'Not generated yet' },
] as const;

type SiteStatus = { generation: 'open' | 'paused'; reason: string; turnstile_site_key: string } & RunsLeft;
type Filter = Omit<Parameters<typeof filterIndex>[1], 'text'>;

export default function Home() {
  const navigate = useNavigate();
  const [site, setSite] = useState<SiteStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [rows, setRows] = useState<IndexRow[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [token, setToken] = useState('');
  const [hint, setHint] = useState('');
  const [ask, setAsk] = useState<{ typed: string; name: string } | null>(null); // "Did you mean Patreon?"
  const [kept, setKept] = useState(''); // a name the user chose to keep as typed
  const input = useRef<HTMLInputElement>(null);
  const [check, setCheck] = useState<CheckState>('pending');
  const [filter, setFilter] = useState<Filter>({ difficulty: '', status: '' });

  useEffect(() => {
    fetch('/api/status')
      .then((r) => (r.ok ? (r.json() as Promise<SiteStatus>) : Promise.reject(new Error(String(r.status)))))
      .then(setSite)
      // Without the status there is no bot check, so a new guide would be refused. Library guides still load.
      .catch(() => setStatusFailed(true));
    fetch('/api/guides')
      .then((r) => (r.ok ? (r.json() as Promise<GuideRow[]>) : Promise.reject(new Error(String(r.status)))))
      .then((guides) => setRows(mergeIndex(guides, list as ListEntry[])))
      .catch(() => {
        setLoadError('Could not load the library. Reload the page to try again.');
        setRows(mergeIndex([], list as ListEntry[]));
      });
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return setHint('Type an app name or URL.');
    start(q);
  };

  const start = (q: string, keep = q === kept) => {
    // A guide already in the library opens at once: no bot check, no run.
    const match = rows && libraryMatch(rows, q);
    if (match) return navigate(`/g/${match.slug}`);
    // Text the Worker would refuse (one letter, symbols) gets its plain message here, before any bot check or run.
    const named = normalise(q);
    if ('error' in named) return setHint(named.error);
    // A near miss of a known name asks first, before the bot check and any spend ("Patreoen" ran and saved a guide).
    const name = !keep && typo(q);
    setAsk(name ? { typed: q, name } : null);
    if (name) return setHint(`Did you mean ${name}?`);
    if (statusFailed) return setHint('The bot check did not load, so new guides cannot start. Reload the page to try again.');
    if (!site) return setHint('Wait a moment for the page to finish loading, then try again.');
    // A failed check or one that needs a click already says so below; only a check still running asks for a moment.
    if (site?.turnstile_site_key && !token) return setHint(check === 'pending' ? 'Wait a moment for the bot check to finish, then try again.' : '');
    navigate(`/new?q=${encodeURIComponent(q)}`, { state: { turnstile: token, kept: keep } });
  };

  const shown = rows ? filterIndex(rows, { ...filter, text: query }) : [];
  // Text the site refuses (localhost, an IP address, a path) gets its refusal, not the promise of a run.
  const typed = query.trim() ? normalise(query) : null;
  const refused = typed && 'error' in typed ? typed.error : null;
  return (
    <>
      <h1>OAuth app readiness guides</h1>
      {/* Counted from the API, so it is empty until the library loads, and left out when it fails to load. */}
      <p className="scope">{rows && !loadError ? scopeLine(rows) : ''}</p>
      <p className="intro">How hard and how slow it is to get your own OAuth app approved at a provider, what an agent can do, and what to use on Composio today.</p>

      {site?.generation === 'paused' && (
        <p className="notice" role="status">
          New guides are paused: {site.reason || 'the daily spending cap is reached.'} Guides in the library still load.
        </p>
      )}
      <form className="ask" role="search" onSubmit={submit}>
        <label htmlFor="q">App name or URL</label>
        <div className="ask-row">
          <input ref={input} id="q" name="q" type="text" maxLength={100} autoComplete="off" spellCheck={false} aria-describedby="q-help" value={query} onChange={(e) => { setQuery(e.target.value); setHint(''); setAsk(null); }} />
          <button type="submit" className="btn btn-primary">
            Get the guide
          </button>
        </div>
        <p id="q-help" className="help">
          A library app's exact name or URL opens its guide at once. For any other app, an agent reads the provider's docs and writes a guide while you watch.
        </p>
        <p className="runs-line">{runsLine(site)}</p>
        <p className="hint" role="status">
          {hint || (check === 'needs-click' && !token ? 'Complete the bot check below to start a new guide.' : '')}
        </p>
        {ask && (
          <div className="ask-row">
            <button type="button" className="btn btn-primary" onClick={() => { setQuery(ask.name); input.current?.focus(); start(ask.name); }}>
              Yes, {ask.name}
            </button>
            <button type="button" className="btn" onClick={() => { setKept(ask.typed); input.current?.focus(); start(ask.typed, true); }}>
              Keep “{ask.typed}”
            </button>
          </div>
        )}
        {check === 'failed' && (
          <p className="hint" role="alert">
            The bot check failed, so a new guide cannot start. Reload the page to try again. Library guides still open.
          </p>
        )}
        {site?.turnstile_site_key && (
          <Turnstile
            siteKey={site.turnstile_site_key}
            onToken={setToken}
            interactionOnly
            onState={(s) => {
              setCheck(s);
              // Clear only the wait message the check answers; a refusal of the typed text stays.
              setHint((h) => (h.startsWith('Wait a moment for the bot check') ? '' : h));
            }}
          />
        )}
      </form>

      <section aria-labelledby="library-heading">
        <h2 id="library-heading">Library</h2>
        <div className="filters">
          <label>
            Difficulty{' '}
            <select value={filter.difficulty} onChange={(e) => setFilter({ ...filter, difficulty: e.target.value as Filter['difficulty'] })}>
              <option value="">Any</option>
              {Object.entries(DIFFICULTY_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Composio status{' '}
            <select value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value as Status | '' })}>
              <option value="">Any</option>
              {Object.entries(STATUS_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="help">
          Verified counts the claims the verifier confirmed against their cited page, out of the claims with a web source.
          {/* Only once the API sends the count the notes need. */}
          {rows?.some((r) => r.unreadable != null) && ' A note beside a low count says why: pages unreadable, or most claims not backed by their source.'}
        </p>
        {loadError && <p role="alert">{loadError}</p>}
        {!rows ? (
          <p>Loading…</p>
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="library-caption">
            <table>
              <caption id="library-caption">
                {shown.length} of {rows.length} apps
              </caption>
              <thead>
                <tr>
                  <th scope="col">App</th>
                  <th scope="col">Guide</th>
                  <th scope="col">Difficulty</th>
                  <th scope="col">Composio</th>
                  <th scope="col">Verified</th>
                </tr>
              </thead>
              {GROUPS.map(({ badge, heading }) => {
                const group = shown.filter((r) => r.badge === badge);
                return group.length === 0 ? null : (
              <tbody key={heading}>
                <tr>
                  <th scope="rowgroup" colSpan={5} className={badge ? `group-${badge}` : undefined}>
                    <span>{heading}</span>
                  </th>
                </tr>
                {group.map((r) => (
                  <tr key={r.slug} className={r.verified ? undefined : 'on-demand'}>
                    <th scope="row">{r.verified ? <Link to={`/g/${r.slug}`}>{r.app}</Link> : r.app}</th>
                    <td>{r.verified ? <span className={`chip badge badge-${r.badge}`}>{r.guide}</span> : <Link to={`/new?q=${encodeURIComponent(r.app)}`}>
                          {r.guide}
                          <span className="visually-hidden"> for {r.app}</span>
                        </Link>}</td>
                    <td>{r.difficulty ? DIFFICULTY_LABEL[r.difficulty] : 'Not known yet'}</td>
                    <td>{STATUS_LABEL[r.composio_status]}</td>
                    <td>
                      {r.verified ? `${r.verified.n} of ${r.verified.m}` : ''}
                      {verifiedNote(r) && <span className="verified-note">{verifiedNote(r)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
                );
              })}
            </table>
          </div>
        )}
        {rows && shown.length === 0 && query.trim() && !ask && (
          <p className="empty">
            {filter.difficulty || filter.status
              ? `No app matches “${query.trim()}” with these filters. Set both filters to Any to search every app.`
              : `No app in the library matches “${query.trim()}”. ${refused ?? 'Select Get the guide and an agent writes one.'}`}
          </p>
        )}
      </section>
    </>
  );
}
