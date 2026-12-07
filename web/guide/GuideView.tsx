// The guide page body (spec section 8): the verdict card on top, then every section with its evidence.
// All guide text is rendered as React text (never HTML); only http(s) and #fn- URLs become links.
import { createContext, Fragment, useContext, useEffect, useRef, useState } from 'react';
import { shownComposio, shownSteps, toolkitUrl } from '../../shared/composio';
import type { Claim, Guide } from '../../shared/guide';
import { toAgentBrief } from '../lib/brief';
import {
  ACTOR_LABEL,
  BADGE_LABEL,
  BAND_LABEL,
  COST_LABEL,
  DIFFICULTY_LABEL,
  hasReconnect,
  isSynthesis,
  LEVEL_LABEL,
  NEED_LABEL,
  NOT_IN_COMPOSIO,
  RECONNECT,
  saysNothing,
  shareText,
  STAGE_LABEL,
  STAGES,
  stageTime,
  STATUS_LABEL,
  stepTime,
  SUMMARY_LABEL,
  VERIFY_LABEL,
} from '../lib/labels';
import { toMarkdown } from '../lib/markdown';
import { firstSentence, hostOf, isFootnote, isHttp, officialSites, oneLine, quoteText } from '../lib/text';
import './guide.css';
import './print.css';

type Band = Guide['body']['tracks'][number]['stages']['own_account']['band'];
const linkText = (url: string) => (isFootnote(url) ? `field note ${url.slice(4)}` : hostOf(url));
const NBSP = String.fromCharCode(160);
/** The longest first sentence the verdict card shows, per field; a longer one is left to the section below, so the card
 * stays on the first screen at 360 x 640 without cutting a sentence. */
const CARD_MAX = { summary: 250, composio: 120, stage: 80 };
/**
 * A text on the verdict card: its first sentence when that is short enough, and a link to the section whenever the card does
 * not show the whole text, so no warning drops off without a cue. With `band`, a sentence that only repeats the band is left out.
 * `short` is a hand-written cut of the text (a stage's card sentence), shown in place of the first sentence.
 */
function CardText({ text, max, href, band, short }: { text: string; max: number; href: string; band?: Band; short?: string }) {
  const full = oneLine(text);
  const adds = (s: string) => (band ? !saysNothing(s, band) : s !== '');
  const first = short ?? firstSentence(full, max);
  const shown = adds(first) ? first : '';
  const more = shown !== full && adds(full);
  return (
    <>
      {shown}
      {more && (
        <>
          {shown && ' '}
          <a className="more" href={href}>
            {shown ? 'More below' : 'Read it below'}
          </a>
        </>
      )}
    </>
  );
}
/** A Composio line on the card. A draft's line carries its verify chip when the verifier downgraded or disputed it; a
 * hand-checked guide's does not (as with its headline), and the chips stay in the Composio section below. */
const CardLine = ({ claim, draft }: { claim: Claim; draft: boolean }) => (
  <>
    {draft && (claim.verify === 'downgraded' || claim.verify === 'disputed') && <span className={`chip verify verify-${claim.verify}`}>{VERIFY_LABEL[claim.verify]}</span>}
    <CardText text={claim.text} max={CARD_MAX.composio} href="#sec-composio" />
  </>
);
/** The label a summary with no source of its own carries instead of a level chip. */
const SummaryLabel = () => <span className="summary-label">{SUMMARY_LABEL}</span>;
/** True while a run is live: a claim still pending is being checked, not left unchecked. */
const Running = createContext(false);

/** The level chip, and the verify chip when there is one. */
function Chips({ claim }: { claim: Claim }) {
  const running = useContext(Running);
  const verify = claim.verify === 'pending' && running ? 'checking' : VERIFY_LABEL[claim.verify];
  return (
    <>
      <span className={`chip level level-${claim.level}`}>{LEVEL_LABEL[claim.level]}</span>
      {/* Keyed by state, so a chip the verifier changes is a new element and fades in (guide.css). */}
      {verify && (
        <span key={verify} className={`chip verify verify-${claim.verify}`}>
          {verify}
        </span>
      )}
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

function ClaimList({ id, title, claims }: { id: string; title: string; claims: Claim[] }) {
  if (claims.length === 0) return null;
  return (
    <section id={id}>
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
      <button type="button" className="btn" onClick={() => copy('as Markdown', toMarkdown(guide))}>
        Copy as Markdown
      </button>
      {/* The page's one primary action: hand the agent steps to your own agent. */}
      <button type="button" className="btn btn-primary" onClick={() => copy('the agent brief', toAgentBrief(guide))}>
        Copy agent brief
      </button>
      <button type="button" className="btn btn-quiet print" onClick={() => window.print()}>
        Print
      </button>
      {/* Closed by default, one line high, so it does not push the guide down on a phone. */}
      <details className="brief-help">
        <summary>How to use the agent brief</summary>
        <ol>
          <li>Paste it as the first message to a coding agent, such as Claude Code or Codex.</li>
          <li>The agent does the steps it can alone, in a browser or terminal you are already signed in to.</li>
          <li>It stops and asks you at every sign-in, secret and review step, and waits until you say it is done.</li>
        </ol>
      </details>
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
  const sources = [...new Set(collectUrls(guide))];
  const official = officialSites(meta.official_domains);
  // Only an app you can connect through Composio today gets the link; a no-app toolkit needs no app of yours to start.
  const start = ['managed', 'managed_caveat', 'own_app_needed'].includes(meta.composio_status) ? toolkitUrl(meta.toolkit) : undefined;
  // "Start today" only where Composio's managed app lets you start today; an own-app toolkit needs your app first.
  const managed = meta.composio_status === 'managed' || meta.composio_status === 'managed_caveat';
  const stepsShown = shownSteps(guide);
  const composio = shownComposio(guide);
  const article = useRef<HTMLElement>(null);
  // "On this page": the sections this guide has, in page order (Miller: a long guide read in named chunks).
  const toc = (
    [
      ['sec-verdict', 'Verdict in full', true],
      ['sec-composio', 'Composio', true],
      ['sec-cost', 'Cost', body.cost.length > 0],
      ['sec-steps', 'Steps', stepsShown.length > 0],
      ['sec-requirements', 'Requirements', body.requirements.length > 0],
      ['sec-customer-approval', 'Customer-side approval', body.customer_approval.length > 0],
      ['sec-gotchas', 'Gotchas', body.gotchas.length > 0],
      ['sec-upcoming', 'Upcoming changes', body.upcoming.length > 0],
      ['sec-blockers', 'Blockers', body.blockers.length > 0],
      ['sec-agent-can', 'What an agent can do', body.agent_can.length > 0],
      ['sec-listing', 'Listing', body.listing.length > 0],
      ['sec-not-found', 'Not found', meta.not_found.length > 0],
      ['sec-field-notes', 'Field notes', meta.field_notes.length > 0],
      ['sec-sources', 'Sources', sources.length > 0],
    ] as const
  ).filter(([, , has]) => has);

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
          <h1>{meta.app}</h1>
          <p className="guide-meta">
            <span className={`chip badge badge-${meta.badge}`}>{BADGE_LABEL[meta.badge]}</span>{' '}
            <span>{shareText(guide)}</span>{' '}
            · <span>checked {meta.checked_on}</span>
          </p>
          <h2 id="verdict-heading" className="visually-hidden">
            Verdict
          </h2>
          {/* One evidence chip at most next to the headline; the verify chip and the rest sit in the sections below. */}
          <p className="summary">
            {/* A hand-checked guide's headline sums up its checked claims, so it carries no Unverified or downgraded chip here; the chips stay in "Verdict in full". */}
            {isSynthesis(body.summary) || meta.badge === 'hand_checked' ? <SummaryLabel /> : <span className={`chip level level-${body.summary.level}`}>{LEVEL_LABEL[body.summary.level]}</span>}{' '}
            <CardText text={body.summary.text} max={CARD_MAX.summary} href="#sec-verdict" />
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
          {/* A select cannot wrap, so on a phone the chosen track's whole name sits under it. */}
          {body.tracks.length > 1 && (
            <p className="track-full" aria-hidden="true">
              {track.name}
            </p>
          )}
          <p className="verdict-line">
            <strong>{DIFFICULTY_LABEL[track.difficulty]}</strong> · {COST_LABEL[track.cost_to_unlimited]}
          </p>
          <ol className="stages" aria-label="Stages">
            {STAGES.map((k) => (
              <li key={k} className={`stage band-${track.stages[k].band}`}>
                <span className="stage-name">{STAGE_LABEL[k]}</span>
                <strong className="band">{BAND_LABEL[track.stages[k].band]}</strong>
                {stageTime(track.stages[k].band, track.stages[k].time.text) && (
                  <span className="stage-time">
                    <CardText text={stageTime(track.stages[k].band, track.stages[k].time.text)} max={CARD_MAX.stage} href="#sec-verdict" band={track.stages[k].band} short={track.stages[k].time.card} />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="composio">
          <p>
            <strong>Composio:</strong> {STATUS_LABEL[meta.composio_status]}
          </p>
          {meta.composio_status === 'not_in_composio' ? (
            <p>{NOT_IN_COMPOSIO}</p>
          ) : (
          <dl>
            {composio.today.text && (
              <>
                <dt>Today</dt>
                <dd>
                  <CardLine claim={composio.today} draft={meta.badge !== 'hand_checked'} />
                </dd>
              </>
            )}
            {composio.move_when.text && (
              <>
                <dt className="wide-only">Move when</dt>
                <dd className="wide-only">
                  <CardLine claim={composio.move_when} draft={meta.badge !== 'hand_checked'} />
                </dd>
              </>
            )}
            {composio.own_vs_managed.text && (
              <>
                <dt className="wide-only">Own OAuth app</dt>
                <dd className="wide-only">
                  <CardLine claim={composio.own_vs_managed} draft={meta.badge !== 'hand_checked'} />
                </dd>
              </>
            )}
          </dl>
          )}
          {start && (
            <p className="start">
              <a href={start} rel="noopener noreferrer">
                {managed ? (
                  <>
                    Start today on Composio<span className="visually-hidden">: the {meta.app} toolkit page</span>
                  </>
                ) : (
                  <>Composio's {meta.app} toolkit page</>
                )}
              </a>
            </p>
          )}
          {meta.composio_status !== 'not_in_composio' && (
            <p className="narrow-only">
              <a href="#sec-composio">When to move to your own OAuth app</a>
            </p>
          )}
          {hasReconnect(meta.composio_status) && <p className="reconnect">{RECONNECT}</p>}
        </div>
      </section>

      <Actions guide={guide} />

      <div className="guide-body">
      <nav className="toc" aria-label="On this page">
        <h2 className="toc-title">On this page</h2>
        <ul>
          {toc.map(([id, title]) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="guide-sections">
      {/* tabIndex -1: the card's links move focus here, not only the scroll. */}
      <section id="sec-verdict" tabIndex={-1}>
        <h2>Verdict in full</h2>
        <div>
          {isSynthesis(body.summary) ? (
            <>
              {body.summary.text} <SummaryLabel />
            </>
          ) : (
            <ClaimView claim={body.summary} />
          )}
        </div>
        {body.tracks.map((t, i) => (
          <section key={i}>
            <h3>{t.name}</h3>
            <p>
              <strong>{DIFFICULTY_LABEL[t.difficulty]}</strong> · {COST_LABEL[t.cost_to_unlimited]}
              {t.scopes.length > 0 && <> · Scopes: {t.scopes.join(', ')}</>}
            </p>
            <ul className="claims">
              {STAGES.map((k) => {
                const text = stageTime(t.stages[k].band, t.stages[k].time.text);
                return (
                <li key={k}>
                  <strong>
                    {STAGE_LABEL[k]} ({BAND_LABEL[t.stages[k].band]}){text ? ':' : '.'}
                  </strong>{' '}
                  {/* A sentence we wrote for a time that says nothing carries no chips: it rates nothing. */}
                  {text && (saysNothing(t.stages[k].time.text, t.stages[k].band) ? text : <ClaimView claim={{ ...t.stages[k].time, text }} />)}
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
                );
              })}
              {t.traction_gate.map((c, j) => (
                <li key={`t${j}`}>
                  <strong>Traction gate:</strong> <ClaimView claim={c} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section id="sec-composio" tabIndex={-1}>
        <h2>Composio</h2>
        <p>{STATUS_LABEL[meta.composio_status]}</p>
        {meta.composio_status === 'not_in_composio' ? (
          <p>{NOT_IN_COMPOSIO}</p>
        ) : (
        <ul className="claims">
          {composio.today.text && (
            <li>
              <strong>Today:</strong> <ClaimView claim={composio.today} />
            </li>
          )}
          {composio.move_when.text && (
            <li>
              <strong>Move when:</strong> <ClaimView claim={composio.move_when} />
            </li>
          )}
          {composio.own_vs_managed.text && (
            <li>
              <strong>Own OAuth app or managed app:</strong> <ClaimView claim={composio.own_vs_managed} />
            </li>
          )}
        </ul>
        )}
        {hasReconnect(meta.composio_status) && <p>{RECONNECT}</p>}
      </section>

      <ClaimList id="sec-cost" title="Cost" claims={body.cost} />

      {stepsShown.length > 0 && (
        <section id="sec-steps">
          <h2>Steps</h2>
          {(['own_account', 'limited', 'unlimited', 'listing'] as const).map((k) => {
            const steps = stepsShown.filter((s) => s.stage === k);
            if (steps.length === 0) return null;
            // Who does the work in this stage, counted, so the split is clear before reading the steps.
            const actors = (['agent', 'you', 'wait'] as const).map((a) => [a, steps.filter((s) => s.actor === a).length] as const).filter(([, n]) => n > 0);
            return (
              <section key={k} className="stage-steps">
                <h3>{STAGE_LABEL[k]}</h3>
                <p className="stage-count">
                  {steps.length} {steps.length === 1 ? 'step' : 'steps'}: {actors.map(([a, n]) => `${n} ${ACTOR_LABEL[a]}`).join(', ')}
                </p>
                <ol className="claims steps">
                  {steps.map((s, i) => (
                    <li key={i}>
                      <span className="step-head">
                        <span className={`chip actor actor-${s.actor}`}>{ACTOR_LABEL[s.actor]}</span> <span className="time">{stepTime(s.time)}</span>
                      </span>{' '}
                      <span className="step-text">
                        <ClaimView claim={s.claim} />
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </section>
      )}

      {body.requirements.length > 0 && (
        <section id="sec-requirements">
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
      <ClaimList id="sec-customer-approval" title="Customer-side approval" claims={body.customer_approval} />
      <ClaimList id="sec-gotchas" title="Gotchas" claims={body.gotchas} />
      {body.upcoming.length > 0 && (
        <section id="sec-upcoming">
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
      <ClaimList id="sec-blockers" title="Blockers" claims={body.blockers} />
      <ClaimList id="sec-agent-can" title="What an agent can do" claims={body.agent_can} />
      <ClaimList id="sec-listing" title="Listing" claims={body.listing} />
      {meta.not_found.length > 0 && (
        <section id="sec-not-found">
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
        <section id="sec-field-notes">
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
        <section id="sec-sources">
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
      </div>
      </div>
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
