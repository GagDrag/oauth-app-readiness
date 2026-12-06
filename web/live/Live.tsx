// Live generation view /new?q= (spec sections 6 to 8): the agent's searches, reads and claims as they arrive,
// then the guide through GuideView, then the verifier's results. Event text is rendered as plain text.
import { useEffect, useReducer, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { parseSse, type RunEvent } from '../../shared/events';
import GuideView from '../guide/GuideView';
import { STAGE_LABEL, STATUS_LABEL } from '../lib/labels';
import { applyEvent, initialState, type TimelineEvent } from './applyEvent';
import Turnstile from './Turnstile';
import './live.css';

const MESSAGES: Record<number, string> = {
  400: 'That is not an app name or URL we can look up. Use up to 100 letters, numbers, spaces, dots or dashes.',
  403: 'The bot check did not pass. Complete it again below.',
  409: 'Someone is generating this guide now. This page opens it as soon as it is ready.',
  429: 'You have started the most new guides we allow per day. Guides in the library still load.',
  503: 'New guides are paused for today because the daily spending cap is reached. Guides in the library still load.',
};
const OTHER = 'Something went wrong on our side. Try again in a minute.';
const isHttp = (url: string) => /^https?:\/\/\S+$/i.test(url);
const section = (s: string) => (s in STAGE_LABEL ? STAGE_LABEL[s as keyof typeof STAGE_LABEL] : s.replaceAll('_', ' '));

function Step({ e }: { e: TimelineEvent }) {
  switch (e.type) {
    case 'search':
      return <>Searching: {e.query}</>;
    case 'read':
      return <>Reading: {isHttp(e.url) ? <a href={e.url} rel="noopener noreferrer">{e.url}</a> : e.url}</>;
    case 'read_failed':
      return <>Could not read: {e.url} ({e.code})</>;
    case 'progress':
      return <em>{e.text}</em>;
    case 'claim':
      return <>Found ({section(e.section)}): {e.text}</>;
    case 'not_found':
      return <>Not found ({section(e.section)}): {e.what}</>;
  }
}

const reducer = (state: typeof initialState, event: RunEvent | null) => (event ? applyEvent(state, event) : initialState);

export default function Live() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const location = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState<string>((location.state as { turnstile?: string } | null)?.turnstile ?? '');
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [state, dispatch] = useReducer(reducer, initialState);
  const [phase, setPhase] = useState<'waiting' | 'running' | 'ended'>('waiting');
  const [notice, setNotice] = useState<{ message: string; retry: boolean } | null>(null);
  const [busySlug, setBusySlug] = useState('');
  const [attempt, setAttempt] = useState(0);
  const started = useRef('');

  useEffect(() => {
    // Forget the router state so a reload does not resend a spent token.
    if (location.state) navigate(location.pathname + location.search, { replace: true, state: null });
    fetch('/api/status')
      .then((r) => r.json() as Promise<{ turnstile_site_key?: string }>)
      .then((s) => setSiteKey(s.turnstile_site_key ?? ''))
      .catch(() => setSiteKey(''));
  }, []);

  useEffect(() => {
    if (!query || siteKey === null || (siteKey && !token)) return;
    const key = `${query}|${attempt}`;
    if (started.current === key) return; // StrictMode runs effects twice; start each attempt once
    started.current = key;
    setPhase('running');
    setToken('');
    run(query, token).finally(() => setPhase('ended'));
  }, [query, siteKey, token, attempt]);

  // 409: poll the guide route every 5 s and open the guide when it is ready.
  useEffect(() => {
    if (!busySlug) return;
    const id = setInterval(async () => {
      const res = await fetch(`/api/guides/${encodeURIComponent(busySlug)}`).catch(() => null);
      if (res?.ok) navigate(`/g/${busySlug}`, { replace: true });
    }, 5000);
    return () => clearInterval(id);
  }, [busySlug, navigate]);

  async function run(q: string, turnstile: string) {
    setNotice(null);
    dispatch(null);
    let res: Response;
    try {
      res = await fetch('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q, turnstile }) });
    } catch {
      return setNotice({ message: 'Could not reach the site. Check your connection and try again.', retry: true });
    }
    const json = !(res.headers.get('content-type') ?? '').includes('text/event-stream');
    if (res.ok && json) {
      const { slug } = (await res.json()) as { slug: string };
      return navigate(`/g/${slug}`, { replace: true });
    }
    if (res.status === 409) {
      const { slug } = (await res.json().catch(() => ({}))) as { slug?: string };
      setBusySlug(slug ?? '');
      return setNotice({ message: MESSAGES[409], retry: false });
    }
    if (!res.ok || !res.body) return setNotice({ message: MESSAGES[res.status] ?? OTHER, retry: res.status === 403 || res.status >= 500 && res.status !== 503 });
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const cut = buffer.lastIndexOf('\n\n');
        if (cut < 0) continue;
        parseSse(buffer.slice(0, cut + 2)).forEach(dispatch);
        buffer = buffer.slice(cut + 2);
      }
    } catch {
      setNotice({ message: 'The connection dropped before the run finished. Try again.', retry: true });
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
  const announce = state.done
    ? `Done. ${state.done.verified.n} of ${state.done.verified.m} claims confirmed.`
    : state.guide
      ? 'The guide is written. Checking its sources now.'
      : state.composio
        ? `Researching ${app}. Composio: ${STATUS_LABEL[state.composio.status]}.`
        : '';
  const failed = notice ?? (state.error ? { message: state.error.message, retry: state.error.retryable } : null);

  return (
    <div className="live">
      {!state.guide && <h1>{failed ? 'Guide for' : 'Generating a guide for'} {app}</h1>}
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
            <button type="button" onClick={retry}>
              Try again
            </button>
          )}
        </div>
      )}
      {phase === 'waiting' && siteKey && !token && (
        <>
          <p>Complete the bot check to start.</p>
          <Turnstile key={attempt} siteKey={siteKey} onToken={setToken} />
        </>
      )}
      {phase === 'running' && !state.app && <p>Starting…</p>}
      {state.done && (
        <p className="live-done">
          Done in {Math.round(state.done.seconds)} s for {state.done.cost_usd.toFixed(2)} USD. {state.done.verified.n} of {state.done.verified.m} claims
          confirmed. Permalink: <Link to={`/g/${state.done.slug}`}>/g/{state.done.slug}</Link>
        </p>
      )}
      {state.guide && !state.done && <p className="live-status">The guide is written. Checking its sources: claims marked “checking” update as each one is checked.</p>}
      {state.guide && <GuideView guide={state.guide} />}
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
