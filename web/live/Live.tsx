// Live generation view /new?q= (spec sections 6 to 8): the agent's searches, reads and claims as they arrive,
// then the guide through GuideView, then the verifier's results. Event text is rendered as plain text.
import { useEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { RunEvent } from '../../shared/events';
import type { Guide } from '../../shared/guide';
import GuideView from '../guide/GuideView';
import { typo } from '../../shared/known';
import { knownSlug, runsLine, type RunsLeft } from '../home/index';
import { labelOf, READ_FAILED_LABEL, SECTION_LABEL, shareText, STATUS_LABEL } from '../lib/labels';
import { isHttp } from '../lib/text';
import { applyEvent, initialState, type TimelineEvent } from './applyEvent';
import { startRun } from './run';
import Turnstile from './Turnstile';
import './live.css';

const MESSAGES: Record<number, string> = {
  400: 'Type an app name or its URL, up to 100 characters.',
  403: 'The bot check did not pass. Select Try again to do it again.',
  409: 'Someone is generating this guide now. This page opens it as soon as it is ready.',
  429: "You have used today's new guides. Try again tomorrow, or browse the library.", // the same words as the API's ip_limited
  503: 'New guides are paused for today because the daily spending cap is reached. Guides in the library still load.',
};
const OTHER = 'Something went wrong on our side. Try again in a minute.';
const NOT_FINISHED = 'That run did not finish. Try again.';
const BUSY_POLL_MS = 5000;
const BUSY_LIMIT_MS = 10 * 60 * 1000;
const section = (s: string) => labelOf(SECTION_LABEL, s);

function Step({ e }: { e: TimelineEvent }) {
  switch (e.type) {
    case 'search':
      return <>Searching: {e.query}</>;
    case 'read':
      return <>Reading: {isHttp(e.url) ? <a href={e.url} rel="noopener noreferrer">{e.url}</a> : e.url}</>;
    case 'read_failed':
      return <>Could not read: {e.url} ({labelOf(READ_FAILED_LABEL, e.code)})</>;
    case 'progress':
      return <em>{e.text}</em>;
    case 'claim':
      return <>Found ({section(e.section)}): {e.text}</>;
    case 'not_found':
      return <>Not found ({section(e.section)}): {e.what}</>;
  }
}

const CHECK = (
  <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const PHASES = ['Research', 'Write the guide', 'Check the sources'] as const;

/** Where the run is, shown from the first moment (Doherty): the phase, what the agent has done so far, and its latest step. */
function Progress({ state, failed }: { state: typeof initialState; failed: boolean }) {
  const count = (t: TimelineEvent['type']) => state.timeline.filter((e) => e.type === t).length;
  const current = state.done ? PHASES.length : state.guide ? 2 : 0;
  const latest = state.timeline.at(-1);
  const counts = [
    [count('search'), 'search', 'searches'],
    [count('read'), 'page read', 'pages read'],
    [count('claim'), 'claim found', 'claims found'],
  ] as const;
  return (
    <div className={`run${failed ? ' run-stopped' : ''}`}>
      <ol className="phases" aria-label="Progress">
        {PHASES.map((p, i) => {
          const at = i < current ? 'done' : i === current && !failed ? 'current' : 'todo';
          return (
            <li key={p} className={`phase phase-${at}`} aria-current={at === 'current' ? 'step' : undefined}>
              <span className="phase-mark" aria-hidden="true">
                {at === 'done' ? CHECK : i + 1}
              </span>
              {p}
            </li>
          );
        })}
      </ol>
      {/* --step: the phases completed, which fill the bar by thirds when motion is reduced (live.css). */}
      {!failed && <div className="run-bar" aria-hidden="true" style={{ '--step': current } as CSSProperties} />}
      <p className="run-counts">
        {counts.map(([n, one, many], i) => (
          <span key={one}>
            {i > 0 && ' · '}
            {n} {n === 1 ? one : many}
          </span>
        ))}
      </p>
      {state.guide ? (
        <p className="run-note">The guide is written. Checking its sources: claims marked “checking” update as each one is checked.</p>
      ) : (
        latest && (
          <p className="run-latest">
            <Step e={latest} />
          </p>
        )
      )}
    </div>
  );
}

const reducer = (state: typeof initialState, event: RunEvent | null) => (event ? applyEvent(state, event) : initialState);

export default function Live() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const location = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState<string>((location.state as { turnstile?: string } | null)?.turnstile ?? '');
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [runs, setRuns] = useState<RunsLeft | null>(null);
  const [state, dispatch] = useReducer(reducer, initialState);
  const [phase, setPhase] = useState<'waiting' | 'running' | 'ended'>('waiting');
  const [notice, setNotice] = useState<{ message: string; retry: boolean } | null>(null);
  const [busySlug, setBusySlug] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState<Guide | null>(null);
  const [copied, setCopied] = useState('');
  const started = useRef('');
  // A direct visit (/new?q=Patreoen) asks "Did you mean Patreon?" before the bot check, as home does; home has asked already,
  // and says so only when the user pressed Keep there. A kept name goes to the Worker with keep, which refuses a near miss without it.
  const [kept, setKept] = useState(() => ((location.state as { kept?: boolean } | null)?.kept ? query : ''));
  // The Worker's own "Did you mean" (a page that skipped the question), asked here with the same two buttons.
  const [asked, setAsked] = useState<{ typed: string; name: string } | null>(null);
  // The names are in the bundle, so the question needs no request and the bot check waits for nothing else.
  const suggestion = query && kept !== query ? (typo(query) ?? (asked?.typed === query ? asked.name : undefined)) : undefined;
  const ready = !suggestion;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Forget the router state so a reload does not resend a spent token.
    if (location.state) navigate(location.pathname + location.search, { replace: true, state: null });
    fetch('/api/status')
      .then((r) => (r.ok ? (r.json() as Promise<{ turnstile_site_key?: string } & RunsLeft>) : Promise.reject(new Error(String(r.status)))))
      .then((s) => {
        setSiteKey(s.turnstile_site_key ?? '');
        setRuns(s);
      })
      // Without the status there is no bot check, and a run would be refused with 403.
      .catch(() => setNotice({ message: 'The bot check did not load. Reload the page to try again.', retry: false }));
  }, []);

  useEffect(() => {
    if (!query || !ready || siteKey === null || (siteKey && !token)) return;
    const key = `${query}|${attempt}`;
    if (started.current === key) return; // StrictMode runs effects twice; start each attempt once
    started.current = key;
    setPhase('running');
    setToken('');
    run(query, token).finally(() => setPhase('ended'));
  }, [query, ready, siteKey, token, attempt]);

  // After a run ends or is refused, the runs left today change: ask again. Without an answer, say the limit without a number.
  useEffect(() => {
    if (phase !== 'ended') return;
    fetch('/api/status')
      .then((r) => (r.ok ? (r.json() as Promise<RunsLeft>) : Promise.reject(new Error(String(r.status)))))
      .then(setRuns)
      .catch(() => setRuns((s) => (s ? { runs_per_day: s.runs_per_day, generation: s.generation } : s)));
  }, [phase]);

  // 409: poll the guide route every 5 s and open the guide when it is ready; give up after 10 minutes.
  useEffect(() => {
    if (!busySlug) return;
    const until = Date.now() + BUSY_LIMIT_MS;
    const id = setInterval(async () => {
      if (Date.now() > until) {
        clearInterval(id);
        setBusySlug('');
        return setNotice({ message: NOT_FINISHED, retry: true });
      }
      const res = await fetch(`/api/guides/${encodeURIComponent(busySlug)}`).catch(() => null);
      if (res?.ok) navigate(`/g/${busySlug}`, { replace: true });
    }, BUSY_POLL_MS);
    return () => clearInterval(id);
  }, [busySlug, navigate]);

  // On done, show the saved guide: claims the verifier did not reach then read "not checked", not "checking".
  const doneSlug = state.done?.slug;
  useEffect(() => {
    if (!doneSlug) return;
    fetch('/api/guides', { cache: 'reload' }).catch(() => {}); // refresh this browser's cached library (max-age=60) so home lists the new guide
    fetch(`/api/guides/${encodeURIComponent(doneSlug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Guide>) : null))
      .then((g) => g && setSaved(g))
      .catch(() => {}); // keep the streamed guide; it shows "not checked" once the run is done
  }, [doneSlug]);

  async function run(q: string, turnstile: string) {
    setNotice(null);
    setSaved(null);
    dispatch(null);
    const outcome = await startRun(fetch, q, turnstile, dispatch, kept === q);
    switch (outcome.kind) {
      case 'cached':
        return navigate(`/g/${outcome.slug}`, { replace: true });
      case 'did_you_mean':
        return setAsked({ typed: q, name: outcome.name });
      case 'busy':
        if (!outcome.slug) return setNotice({ message: NOT_FINISHED, retry: true });
        setBusySlug(outcome.slug);
        return setNotice({ message: MESSAGES[409], retry: false });
      case 'refused':
        // The page reads a 503 as paused; the line stays hidden even if the status refetch fails.
        if (outcome.status === 503) setRuns((s) => (s ? { ...s, generation: 'paused' } : s));
        return setNotice({ message: MESSAGES[outcome.status] ?? OTHER, retry: outcome.status === 403 || (outcome.status >= 500 && outcome.status !== 503) });
      case 'offline':
        return setNotice({ message: 'Could not reach the site. Check your connection and try again.', retry: true });
      case 'stopped':
        return setNotice({ message: 'The run stopped before it finished. Try again.', retry: true });
      case 'finished':
        return;
    }
  }

  const retry = () => {
    setBusySlug('');
    setAttempt((a) => a + 1);
    setPhase('waiting');
  };

  if (!query) {
    return (
      <p>
        Type an app name on the <Link to="/">home page</Link> to generate a guide.
      </p>
    );
  }

  const app = state.app ?? query;
  const guide = saved ?? state.guide;
  const share = guide ? shareText(guide) : null;
  const announce = state.done && share
    ? `Guide ready. ${share}.`
    : state.guide
      ? 'The guide is written. Checking its sources now.'
      : state.composio
        ? `Researching ${app}. Composio: ${STATUS_LABEL[state.composio.status]}.`
        : suggestion
          ? `Did you mean ${suggestion}?`
          : '';
  const failed = notice ?? (state.error ? { message: state.error.message, retry: state.error.retryable } : null);
  const permalink = state.done ? `/g/${state.done.slug}` : '';
  // A library guide opens at once and costs nothing; any other name starts over with that name.
  // Focus goes to the h1 before the buttons go, so it never falls to the page body.
  const pick = (name: string) => {
    const slug = knownSlug(name);
    heading.current?.focus();
    retry(); // after the Worker asked, the attempt has ended; a new one gets a fresh bot check
    navigate(slug ? `/g/${slug}` : `/new?q=${encodeURIComponent(name)}`, { replace: true });
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(permalink, window.location.href).href);
      setCopied('Copied the link.');
    } catch {
      setCopied('Copy failed. Your browser blocked the clipboard.');
    }
  };

  return (
    <div className="live">
      {!state.guide && (
        <h1 ref={heading} tabIndex={-1}>
          {failed || suggestion ? 'Guide for' : 'Generating a guide for'} {app}
        </h1>
      )}
      <p className="visually-hidden" aria-live="polite">
        {announce}
      </p>
      {state.composio && !state.guide && (
        <p className="live-status">
          <strong>Composio:</strong> {STATUS_LABEL[state.composio.status]}
          {state.composio.toolkit && <> (toolkit {state.composio.toolkit})</>}
        </p>
      )}
      {failed && (
        <div className="live-actions" role="alert">
          <p>{failed.message}</p>
          {failed.retry && phase === 'ended' && (
            <button type="button" className="btn btn-primary" onClick={retry}>
              Try again
            </button>
          )}
        </div>
      )}
      {suggestion && (
        <div className="live-actions">
          <p>Did you mean {suggestion}?</p>
          <button type="button" className="btn btn-primary" onClick={() => pick(suggestion)}>
            Yes, {suggestion}
          </button>{' '}
          <button type="button" className="btn" onClick={() => { heading.current?.focus(); setKept(query); retry(); }}>
            Keep “{query}”
          </button>
        </div>
      )}
      {phase === 'waiting' && ready && siteKey && !token && (
        <>
          <p>Complete the bot check to start.</p>
          <Turnstile key={attempt} siteKey={siteKey} onToken={setToken} />
        </>
      )}
      {phase === 'running' && !state.app && <p className="live-status">Starting…</p>}
      {/* A refusal (409, 429, 503, 403, 500) starts no run, so it gets no run panel. The result panel takes the run panel's
          place in the same grid cell, so the guide below does not jump when the run ends. */}
      {phase !== 'waiting' && (state.app || !failed) && !suggestion && (
        <div className="run-slot">
          <Progress state={state} failed={!!failed} />
          {state.done && (
        // The end of the run: one clear result, with the link to share.
        <div className="live-done">
          <span className="done-mark" aria-hidden="true">
            {CHECK}
          </span>
          <div>
            {/* What the user got first; then how much of it the verifier confirmed, and where that is explained. */}
            <p className="done-line">
              Guide ready. Done in {Math.round(state.done.seconds)} s for {state.done.cost_usd.toFixed(2)} USD.
            </p>
            {share && (
              <p className="done-share">
                {share}. <a href="/method#verifier">What this means</a>
              </p>
            )}
            <p className="done-link">
              Permalink: <Link to={permalink}>{permalink}</Link>{' '}
              <button type="button" className="btn" onClick={copyLink}>
                Copy link
              </button>{' '}
              <span role="status" className="copy-status">
                {copied}
              </span>
            </p>
          </div>
        </div>
          )}
        </div>
      )}
      {/* Always in the page, so nothing below moves when it fills; during a run its count is out of date, so no number. */}
      <p className="runs-line">{runsLine(phase === 'running' ? { runs_per_day: runs?.runs_per_day } : runs)}</p>
      {guide && <GuideView guide={guide} live={!state.done && !failed} />}
      {state.timeline.length > 0 && (
        <section aria-labelledby="timeline-heading">
          <h2 id="timeline-heading">What the agent did</h2>
          <ol className="timeline">
            {state.timeline.map((e, i) => (
              <li key={i} className={`t-${e.type}`}>
                <Step e={e} />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
