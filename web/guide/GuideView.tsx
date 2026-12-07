// The guide page body (spec section 8): the verdict card on top, then every section with its evidence.
// All guide text is rendered as React text (never HTML); only http(s) and #fn- URLs become links.
import { createContext, Fragment, useContext, useEffect, useRef, useState } from 'react';
import { verifiedShare, type Claim, type Guide } from '../../shared/guide';
import { toAgentBrief } from '../lib/brief';
import {
  ACTOR_LABEL,
  BADGE_LABEL,
  BAND_LABEL,
  COST_LABEL,
  DIFFICULTY_LABEL,
  LEVEL_LABEL,
  NEED_LABEL,
  RECONNECT,
  STAGE_LABEL,
  STAGES,
  STATUS_LABEL,
  VERIFY_LABEL,
} from '../lib/labels';
import { toMarkdown } from '../lib/markdown';
import { hostOf, isFootnote, isHttp, officialSites, quoteText } from '../lib/text';
import './guide.css';
import './print.css';

const linkText = (url: string) => (isFootnote(url) ? `field note ${url.slice(4)}` : hostOf(url));
const NBSP = String.fromCharCode(160);
/** True while a run is live: a claim still pending is being checked, not left unchecked. */
const Running = createContext(false);

/** The level chip, and the verify chip when there is one. `unlessConfirmed` hides a confirmed chip (the verdict card). */
function Chips({ claim, unlessConfirmed = false }: { claim: Claim; unlessConfirmed?: boolean }) {
  const running = useContext(Running);
  const verify = claim.verify === 'pending' && running ? 'checking' : VERIFY_LABEL[claim.verify];
  return (
    <>
      <span className={`chip level level-${claim.level}`}>{LEVEL_LABEL[claim.level]}</span>
      {verify && !(unlessConfirmed && claim.verify === 'confirmed') && <span className={`chip verify verify-${claim.verify}`}>{verify}</span>}
    </>
  );
}

function ClaimView({ claim }: { claim: Claim }) {
  const links = claim.sources.filter((s) => isHttp(s.url) || isFootnote(s.url));
  const quotes = claim.sources.map((s) => quoteText(s.quote)).filter(Boolean);
  return (
    <>
      {claim.text}{' '}
      <span className="claim-meta">
        <Chips claim={claim} />
        {links.map((s, i) => (
          // The space lets a row of links wrap between links, not inside a host name.
          <Fragment key={i}>
            {' '}
            <a className="source" href={s.url} rel="noopener noreferrer">
              {linkText(s.url)}
            </a>
          </Fragment>
        ))}
      </span>
      {quotes.length > 0 && (
        <details className="quote">
          <summary>{quotes.length > 1 ? 'Quotes' : 'Quote'}</summary>
          {quotes.map((q, i) => (
            <blockquote key={i}>{q}</blockquote>
          ))}
        </details>
      )}
    </>
  );
}

function ClaimList({ title, claims }: { title: string; claims: Claim[] }) {
  if (claims.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="claims">
        {claims.map((c, i) => (
          <li key={i}>
            <ClaimView claim={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Actions({ guide }: { guide: Guide }) {
  const [message, setMessage] = useState('');
  const timer = useRef(0);
  const last = useRef('');
  const say = (text: string) => {
    // VoiceOver skips a message identical to the last one; a no-break space makes it differ.
    const next = text === last.current ? text + NBSP : text;
    last.current = next;
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = window.setTimeout(() => setMessage(''), 4000);
  };
  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      say(`Copied ${what}.`);
    } catch {
      say('Copy failed. Your browser blocked the clipboard.');
    }
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="guide-actions">
      <button type="button" onClick={() => copy('as Markdown', toMarkdown(guide))}>
        Copy as Markdown
      </button>
      <button type="button" onClick={() => copy('the agent brief', toAgentBrief(guide))}>
        Copy agent brief
      </button>
      <button type="button" onClick={() => window.print()}>
        Print
      </button>
      <span role="status" className="copy-status">
        {message}
      </span>
    </div>
  );
}

export default function GuideView({ guide, live = false }: { guide: Guide; live?: boolean }) {
  const { meta, body } = guide;
  const [trackIndex, setTrackIndex] = useState(0);
  const track = body.tracks[Math.min(trackIndex, body.tracks.length - 1)];
  const share = verifiedShare(guide);
  const sources = [...new Set(collectUrls(guide))];
  const official = officialSites(meta.official_domains);
  const article = useRef<HTMLElement>(null);

  // Print shows every quote: open all disclosures before the print dialog renders.
  useEffect(() => {
    const open = () => article.current?.querySelectorAll('details').forEach((d) => (d.open = true));
    window.addEventListener('beforeprint', open);
    return () => window.removeEventListener('beforeprint', open);
  }, []);

  return (
    <Running.Provider value={live}>
    <article className="guide" ref={article}>
      <section className="verdict" aria-labelledby="verdict-heading">
        <div className="verdict-main">
          <h1 className="clamp">{meta.app}</h1>
          <p className="guide-meta">
            <span className={`chip badge badge-${meta.badge}`}>{BADGE_LABEL[meta.badge]}</span>{' '}
            <span>
              {share.n} of {share.m} claims confirmed
            </span>{' '}
            · <span>checked {meta.checked_on}</span>
          </p>
          <h2 id="verdict-heading" className="visually-hidden">
            Verdict
          </h2>
          <p className="summary clamp">
            <Chips claim={body.summary} unlessConfirmed /> {body.summary.text}
          </p>
          {body.tracks.length > 1 && (
            <label className="track-switch">
              Track{' '}
              <select value={trackIndex} onChange={(e) => setTrackIndex(Number(e.target.value))}>
                {body.tracks.map((t, i) => (
                  <option key={i} value={i}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="verdict-line">
            <strong>{DIFFICULTY_LABEL[track.difficulty]}</strong> · {COST_LABEL[track.cost_to_unlimited]}
          </p>
          <ol className="stages" aria-label="Stages">
            {STAGES.map((k) => (
              <li key={k} className={`stage band-${track.stages[k].band}`}>
                <span className="stage-name">{STAGE_LABEL[k]}</span>
                <strong className="band">{BAND_LABEL[track.stages[k].band]}</strong>
                <span className="clamp stage-time">{track.stages[k].time.text}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="composio">
          <p>
            <strong>Composio:</strong> {STATUS_LABEL[meta.composio_status]}
          </p>
          <dl>
            <dt>Today</dt>
            <dd className="clamp">
              <Chips claim={body.composio.today} unlessConfirmed /> {body.composio.today.text}
            </dd>
            <dt>Move when</dt>
            <dd className="clamp">{body.composio.move_when.text}</dd>
            <dt>Own OAuth app</dt>
            <dd className="clamp">{body.composio.own_vs_managed.text}</dd>
          </dl>
          <p className="reconnect">{RECONNECT}</p>
        </div>
      </section>

      <Actions guide={guide} />

      <section>
        <h2>Verdict in full</h2>
        <div>
          <ClaimView claim={body.summary} />
        </div>
        {body.tracks.map((t, i) => (
          <section key={i}>
            <h3>{t.name}</h3>
            <p>
              <strong>{DIFFICULTY_LABEL[t.difficulty]}</strong> · {COST_LABEL[t.cost_to_unlimited]}
              {t.scopes.length > 0 && <> · Scopes: {t.scopes.join(', ')}</>}
            </p>
            <ul className="claims">
              {STAGES.map((k) => (
                <li key={k}>
                  <strong>
                    {STAGE_LABEL[k]} ({BAND_LABEL[t.stages[k].band]}):
                  </strong>{' '}
                  <ClaimView claim={t.stages[k].time} />
                  {t.stages[k].conditions.length > 0 && (
                    <ul className="claims">
                      {t.stages[k].conditions.map((c, j) => (
                        <li key={j}>
                          <ClaimView claim={c} />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
              {t.traction_gate.map((c, j) => (
                <li key={`t${j}`}>
                  <strong>Traction gate:</strong> <ClaimView claim={c} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section>
        <h2>Composio</h2>
        <p>{STATUS_LABEL[meta.composio_status]}</p>
        <ul className="claims">
          <li>
            <strong>Today:</strong> <ClaimView claim={body.composio.today} />
          </li>
          <li>
            <strong>Move when:</strong> <ClaimView claim={body.composio.move_when} />
          </li>
          <li>
            <strong>Own OAuth app or managed app:</strong> <ClaimView claim={body.composio.own_vs_managed} />
          </li>
        </ul>
        <p>{RECONNECT}</p>
      </section>

      <ClaimList title="Cost" claims={body.cost} />

      {body.steps.length > 0 && (
        <section>
          <h2>Steps</h2>
          {(['own_account', 'limited', 'unlimited', 'listing'] as const).map((k) => {
            const steps = body.steps.filter((s) => s.stage === k);
            if (steps.length === 0) return null;
            return (
              <section key={k}>
                <h3>{STAGE_LABEL[k]}</h3>
                <ol className="claims steps">
                  {steps.map((s, i) => (
                    <li key={i}>
                      <span className={`chip actor actor-${s.actor}`}>{ACTOR_LABEL[s.actor]}</span> <span className="time">{s.time}</span>{' '}
                      <ClaimView claim={s.claim} />
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </section>
      )}

      {body.requirements.length > 0 && (
        <section>
          <h2>Requirements</h2>
          <ul className="claims">
            {body.requirements.map((r, i) => (
              <li key={i}>
                <strong>
                  {r.item} ({NEED_LABEL[r.need]}):
                </strong>{' '}
                <ClaimView claim={r.claim} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <ClaimList title="Customer-side approval" claims={body.customer_approval} />
      <ClaimList title="Gotchas" claims={body.gotchas} />
      {body.upcoming.length > 0 && (
        <section>
          <h2>Upcoming changes</h2>
          <ul className="claims">
            {body.upcoming.map((u, i) => (
              <li key={i}>
                <strong>{u.date}:</strong> <ClaimView claim={u.claim} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <ClaimList title="Blockers" claims={body.blockers} />
      <ClaimList title="What an agent can do" claims={body.agent_can} />
      <ClaimList title="Listing" claims={body.listing} />
      {meta.not_found.length > 0 && (
        <section>
          <h2>Not found</h2>
          <ul className="claims">
            {meta.not_found.map((n, i) => (
              <li key={i}>
                {n.what} <span className="claim-meta">Checked:</span>{' '}
                {n.checked.filter(isHttp).map((u) => (
                  <Fragment key={u}>
                    {' '}
                    <a className="source" href={u} rel="noopener noreferrer">
                      {linkText(u)}
                    </a>
                  </Fragment>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
      {meta.field_notes.length > 0 && (
        <section>
          <h2>Field notes</h2>
          <ul className="claims">
            {meta.field_notes.map((n) => (
              <li key={n.id} id={`fn-${n.id}`}>
                <strong>
                  {n.date}, {n.minutes} min:
                </strong>{' '}
                {n.did} Saw: {n.saw}
              </li>
            ))}
          </ul>
        </section>
      )}
      {sources.length > 0 && (
        <section>
          <h2>Sources</h2>
          <ol className="sources">
            {sources.map((u) => (
              <li key={u}>
                <a href={u} rel="noopener noreferrer">
                  {u}
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}
      {official && <p className="official">{official}</p>}
    </article>
    </Running.Provider>
  );
}

/** Every http(s) URL the guide cites or checked, in order of first use. */
function collectUrls(guide: Guide): string[] {
  const urls: string[] = [];
  JSON.stringify(guide.body, (key, value) => {
    if (key === 'url' && typeof value === 'string' && isHttp(value)) urls.push(value);
    return value;
  });
  return [...urls, ...guide.meta.not_found.flatMap((n) => n.checked.filter(isHttp))];
}
