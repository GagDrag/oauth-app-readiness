// /report (spec section 10): only what data/report.json holds, read at build time.
import { Link } from 'react-router';
import data from '../../data/report.json';
import { Report as ReportSchema, type HandCheck } from '../../shared/report';
import { FIELD_LABEL, labelOf } from '../lib/labels';
import { hostOf, isHttp } from '../lib/text';
import { cellOutcome, headline, summarize, type Outcome } from './summary';
import './report.css';

const report = ReportSchema.parse(data);
const summary = summarize(report);
const head = headline(report.eval_run);
const MARK: Record<Outcome, string> = { agree: '✓ agree', partial: '≈ partial', disagree: '✗ disagree', unscored: '– no expected value' };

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
      )}
    </section>
  );
}

export default function Report() {
  const by = (o: HandCheck['outcome']) => report.hand_checks.filter((c) => c.outcome === o);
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
      <p className="headline">
        <strong>{head.verdict}</strong>
        {report.eval_run ? '.' : ': no eval run is recorded yet.'} Report updated {report.updated_on}. Eval run date: {head.date}. Spent: {head.spent}. Retries:{' '}
        {head.retries}. Split votes: {head.splitVotes}.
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

      <section>
        <h2>Agent against hand-checked guides</h2>
        {summary.apps.length === 0 ? (
          <p className="muted">No eval rows yet.</p>
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="agree-caption">
            <table>
              <caption id="agree-caption">Track 1 of each guide, field by field: ✓ agree, ≈ partial, ✗ disagree, – no expected value (not counted)</caption>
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

      <section>
        <h2>Hand-check log</h2>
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
