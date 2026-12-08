// /report (spec section 10): what data/report.json holds, read at build time, plus the draft counts from GET /api/guides.
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import data from '../../data/report.json';
import { Report as ReportSchema, type HandCheck } from '../../shared/report';
import { FIELD_LABEL, labelOf } from '../lib/labels';
import { hostOf, isHttp } from '../lib/text';
import batch from '../../data/batch/results.json';
import { agentLine, batchLine, draftLine, reverifyText, RUNS_4_AND_5, cellOutcome, examples, headline, history, liveRun, RED_TEAM, runLine, summarize, WHY_NOT_MET, type Outcome } from './summary';
import './report.css';

const report = ReportSchema.parse(data);
const summary = summarize(report);
const head = headline(report.eval_run);
const earlier = history(report);
const live = liveRun(report);
const failed = (check: string) => live?.checks.some((c) => c.check === check && !c.pass);
const REPO = 'https://github.com/GagDrag/oauth-app-readiness/blob/main/';
const MARK: Record<Outcome, string> = { agree: '✓ agree', partial: '≈ partial', disagree: '✗ disagree', unscored: '– no expected value', not_judged: '– not judged' };

function Source({ url }: { url: string }) {
  return isHttp(url) ? (
    <a href={url} rel="noopener noreferrer">
      {hostOf(url)}
    </a>
  ) : (
    <>{url}</>
  );
}

function Checks({ title, checks, corrected = false }: { title: string; checks: HandCheck[]; corrected?: boolean }) {
  return (
    <section>
      <h3>
        {title} ({checks.length})
      </h3>
      {checks.length === 0 ? (
        <p className="muted">None.</p>
      ) : (
        // Hundreds of checks: closed by default so the page stays short enough to scan (and to screenshot whole).
        <details>
          <summary>Show the {checks.length} checks</summary>
        <ul className="checks">
          {checks.map((c, i) => (
            <li key={i}>
              <Link to={`/g/${c.slug}`}>{c.slug}</Link>:{' '}
              {corrected ? (
                <>
                  <del>{c.before}</del> <span aria-hidden="true">→</span>
                  <span className="visually-hidden">corrected to</span> <ins>{c.after}</ins>
                </>
              ) : (
                c.claim
              )}{' '}
              <span className="muted">
                {c.checked_on} · <Source url={c.source} />
              </span>
            </li>
          ))}
        </ul>
        </details>
      )}
    </section>
  );
}

export default function Report() {
  // The drafts as the library holds them now (after the re-verify), the same counts the home table shows.
  const [drafts, setDrafts] = useState('');
  useEffect(() => {
    fetch('/api/guides')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => setDrafts(draftLine(rows)))
      .catch(() => {}); // the sentence is left out when the library does not load
  }, []);
  const by = (o: HandCheck['outcome']) => report.hand_checks.filter((c) => c.outcome === o);
  const total = report.hand_checks.length;
  const checkedGuides = new Set(report.hand_checks.map((c) => c.slug)).size;
  const guides = [...new Set([...summary.apps, ...report.hand_checks.map((c) => c.slug), ...report.field_notes.map((n) => n.slug)])].sort();
  const cell = (slug: string, field: string) => report.evals.find((r) => r.slug === slug && r.field === field);
  return (
    <article className="report">
      {head.fake && (
        <p className="fake-run" role="note">
          Test data, not a real run.
        </p>
      )}
      <h1>Verification report</h1>
      {/* Context before the verdicts: whose bar this is, what the newest live-agent run shows, and what changed. Every
          number comes from data/report.json; every Fail stays in the tables below. */}
      <section className="lead" aria-labelledby="lead-heading">
        <h2 id="lead-heading" className="visually-hidden">
          In short
        </h2>
        <p>
          <strong>The bar is my own.</strong> It is stricter than the brief, which asks for a library of guides, not a score: a run passes only when all{' '}
          {live?.checks.length ?? 'the'} checks below hold in it.
        </p>
        {live && (
          <p>
            {runLine(live)}
            {failed('Median verified share') && ' The verifier confirms a claim only when its cited page loads, shows the quote and supports the claim.'}
          </p>
        )}
        <p className="why">
          <strong>Why the bar is not fully met yet.</strong> {WHY_NOT_MET} The measurements:{' '}
          <a href={`${REPO}docs/measurements/t16-round2.md`}>research coverage</a>, <a href={`${REPO}docs/measurements/t27.md`}>run 5</a>.
        </p>
        <p>
          <strong>What I changed after these results:</strong> agent output is labelled "Agent draft, not hand-checked" and listed under the hand-checked
          guides (<a href={`${REPO}docs/adr/0012-batch-runs-without-the-eval-gate.md`}>the decision</a>); I had an agent trace every claim the verifier could not re-check
          in the batch, {reverifyText()} (<a href={`${REPO}docs/measurements/t17-unreachable.md`}>the measurement</a>); typed citation markers are
          stripped from agent text (<a href={`${REPO}docs/redteam.md`}>the red-team report</a>).
        </p>
      </section>

      <section aria-labelledby="changed-heading">
        <h2 id="changed-heading">What checking the guides changed</h2>
        <p>
          {total} checks of claims in the {checkedGuides} hand-checked guides: {by('confirmed').length} confirmed, {by('corrected').length} corrected,{' '}
          {by('could_not_verify').length} could not verify. Three of the corrections, each with one of its sources: the research claim before, and what the
          guide says after.
        </p>
        <ul className="checks examples">
          {examples(report).map((c) => (
            <li key={c.claim}>
              <Link to={`/g/${c.slug}`}>{c.slug}</Link>: research claim <del>{c.before}</del> <span aria-hidden="true">→</span> guide now{' '}
              <ins>{c.after}</ins>{' '}
              <span className="muted">
                <Source url={c.source} />
              </span>
            </li>
          ))}
        </ul>
        <p>
          {batchLine(batch)}
          {drafts && ` ${drafts}`} <a href={`${REPO}docs/measurements/t17.md`}>The batch measurement</a>.
        </p>
        <p>
          A red team ran {RED_TEAM.apps} unfamiliar apps through the site: {RED_TEAM.first} had a guide on screen at the first try, {RED_TEAM.retry} after one
          "Try again". <a href={`${REPO}docs/redteam.md`}>The red-team report</a>.
        </p>
      </section>

      <h2>Newest run</h2>
      {report.runs?.[0] && <p className="run-agent">{agentLine(report.runs[0])}</p>}
      <p>
        {RUNS_4_AND_5} <a href={`${REPO}docs/measurements/t27.md`}>The measurement</a>.
      </p>
      <p className="headline">
        <strong className={head.verdict === 'Pass' ? 'verdict-true' : head.verdict === 'Fail' ? 'verdict-false' : undefined}>{head.verdict}</strong>
        {head.note && ` (${head.note})`}
        {report.eval_run ? '.' : ': no eval run is recorded yet.'} Report updated {report.updated_on}. Eval run date: {head.date}. Spent: {head.spent}. Retries:{' '}
        {head.retries}. Split votes: {head.splitVotes}. Dropped judge votes: {head.droppedVotes}.
      </p>

      <section>
        <h2>Pass criteria</h2>
        {!report.eval_run ? (
          <p className="muted">No data: the criteria are checked when an eval run is recorded.</p>
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="criteria-caption">
            <table>
              <caption id="criteria-caption">Criteria from the spec, checked against the eval run</caption>
              <thead>
                <tr>
                  <th scope="col">Criterion</th>
                  <th scope="col">Needed</th>
                  <th scope="col">Result</th>
                  <th scope="col">Verdict</th>
                </tr>
              </thead>
              <tbody>
                {report.eval_run.checks.map((c) => (
                  <tr key={c.check}>
                    <th scope="row">{c.check}</th>
                    <td>{c.need}</td>
                    <td>{c.got}</td>
                    <td className={`verdict-${c.pass}`}>{c.pass ? '✓ Pass' : '✗ Fail'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {earlier.length > 0 && (
        <section>
          <h2>Earlier runs</h2>
          <details>
            <summary>Show the {earlier.length} earlier runs, failed runs included</summary>
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="history-caption">
            <table>
              <caption id="history-caption">Every earlier eval run, newest first, failed runs included</caption>
              <thead>
                <tr>
                  <th scope="col">Run date</th>
                  <th scope="col">Live agent</th>
                  <th scope="col">Note</th>
                  <th scope="col">Verdict</th>
                  <th scope="col">Checks passed</th>
                  <th scope="col">Spent</th>
                </tr>
              </thead>
              <tbody>
                {earlier.map((r) => (
                  <tr key={r.source}>
                    <th scope="row">{r.date}</th>
                    <td>{r.agent}</td>
                    <td>{r.note}</td>
                    <td className={`verdict-${r.verdict === 'Pass'}`}>{r.verdict === 'Pass' ? '✓ Pass' : '✗ Fail'}</td>
                    <td>{r.checks}</td>
                    <td>{r.spent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </details>
        </section>
      )}

      <section>
        <h2>Agent against hand-checked guides</h2>
        {summary.apps.length === 0 ? (
          <p className="muted">No eval rows yet.</p>
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="agree-caption">
            <table>
              <caption id="agree-caption">
                Track 1 of each guide, field by field: ✓ agree, ≈ partial (a key fact stated in part), ✗ disagree (a key fact missing or contradicted), – no
                expected value or not judged (not counted)
              </caption>
              <thead>
                <tr>
                  <th scope="col">App</th>
                  {summary.fields.map((f) => (
                    <th scope="col" key={f.field}>
                      {labelOf(FIELD_LABEL, f.field)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {summary.apps.map((slug) => (
                  <tr key={slug}>
                    <th scope="row">
                      <Link to={`/g/${slug}`}>{slug}</Link>
                    </th>
                    {summary.failed[slug] !== undefined ? (
                      <td colSpan={summary.fields.length} className="o-disagree">
                        ✗ Run failed: {summary.failed[slug]}
                      </td>
                    ) : summary.fields.map((f) => {
                      const r = cell(slug, f.field);
                      return (
                        <td key={f.field} className={r ? `o-${cellOutcome(r)}` : ''} title={r ? `expected ${r.expected}, got ${r.got}` : undefined}>
                          {r ? MARK[cellOutcome(r)] : ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Exact match</th>
                  {summary.fields.map((f) => (
                    <td key={f.field}>
                      {f.agree} of {f.agree + f.partial + f.disagree}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {summary.facts.apps.length > 0 && (
        <section>
          <h2>Key facts</h2>
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="facts-caption">
            <table>
              <caption id="facts-caption">
                Key facts per app. Three judge votes per fact: a malformed vote is dropped and the majority of the valid votes wins, with at least two
                valid votes; a 1 to 1 split counts as missing. Only stated counts toward the pass line; partial counts as not stated. Not judged: the
                judge failed after three tries, or the run gave no guide.
              </caption>
              <thead>
                <tr>
                  <th scope="col">App</th>
                  <th scope="col">Stated</th>
                  <th scope="col">Partial</th>
                  <th scope="col">Missing</th>
                  <th scope="col">Contradicted</th>
                  <th scope="col">Not judged</th>
                </tr>
              </thead>
              <tbody>
                {summary.facts.apps.map((a) => (
                  <tr key={a.slug}>
                    <th scope="row">{a.slug}</th>
                    <td>{a.stated}</td>
                    <td>{a.partial}</td>
                    <td>{a.missing}</td>
                    <td>{a.contradicted}</td>
                    <td>{a.judge ? `${a.not_judged}: ${a.judge}` : a.not_judged}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td>{summary.facts.total.stated}</td>
                  <td>{summary.facts.total.partial}</td>
                  <td>{summary.facts.total.missing}</td>
                  <td>{summary.facts.total.contradicted}</td>
                  <td>{summary.facts.total.not_judged}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      <section>
        <h2>Hand-check log</h2>
        <p className="log-intro">
          {total} checks of claims in the {checkedGuides} hand-checked guides against their sources. Confirmed ({by('confirmed').length}): the source says it as
          the guide did. Corrected ({by('corrected').length} of {total}): the claim was rewritten to say only what the source or my setup attempt shows, or
          its quote was fixed; each one shows its text before and after. Could not verify ({by('could_not_verify').length}): no source states
          it, or the sources disagree, so the claim stays Unverified.
        </p>
        <Checks title="Confirmed" checks={by('confirmed')} />
        <Checks title="Corrected" checks={by('corrected')} corrected />
        <Checks title="Could not verify" checks={by('could_not_verify')} />
        <section>
          <h3>Tested by us ({report.field_notes.length})</h3>
          {report.field_notes.length === 0 ? (
            <p className="muted">None yet.</p>
          ) : (
            <ul className="checks">
              {report.field_notes.map((n) => (
                <li key={`${n.slug}-${n.id}`}>
                  <Link to={`/g/${n.slug}#fn-${n.id}`}>{n.slug}</Link>: {n.did} Saw: {n.saw}{' '}
                  <span className="muted">
                    {n.date} · {n.minutes} min
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>

      <section>
        <h2>Hand-checked guides</h2>
        <ul className="guide-links">
          {guides.map((slug) => (
            <li key={slug}>
              <Link to={`/g/${slug}`}>{slug}</Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
