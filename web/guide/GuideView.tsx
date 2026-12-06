// Renders a guide plainly. T01 builds the real guide page on top of this.
// All guide text is rendered as React text (never HTML); only http(s) source URLs become links.
import type { Claim, Guide } from '../../shared/guide';

const LEVEL_LABEL = { tested: 'Tested by us', docs: 'Docs say', community: 'Community reports', unverified: 'Unverified' } as const;
const STAGE_LABEL = { own_account: 'Your own account', limited: 'Limited outside use', unlimited: 'Unlimited use' } as const; // GLOSSARY "Stage"
const isHttp = (url: string) => /^https?:\/\//i.test(url);

function ClaimText({ claim }: { claim: Claim }) {
  return (
    <>
      <span className={`level level-${claim.level}`}>{LEVEL_LABEL[claim.level]}</span>
      {claim.text}
      {claim.verify === 'pending' && claim.sources.length > 0 && <small> (checking)</small>}
      {claim.sources.filter((s) => isHttp(s.url)).map((s, i) => (
        <small key={i}>
          {' '}
          <a href={s.url} rel="noopener noreferrer">
            source
          </a>
        </small>
      ))}
    </>
  );
}

function ClaimList({ title, claims }: { title: string; claims: Claim[] }) {
  if (claims.length === 0) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {claims.map((c, i) => (
          <li key={i}>
            <ClaimText claim={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function GuideView({ guide }: { guide: Guide }) {
  const { meta, body } = guide;
  return (
    <article>
      <h1>{meta.app}</h1>
      <p>
        {meta.badge === 'hand_checked' ? 'Hand-checked' : 'Agent-generated'} · checked {meta.checked_on}
      </p>
      <p>
        <ClaimText claim={body.summary} />
      </p>
      {body.tracks.map((t, i) => (
        <section key={i}>
          <h2>{t.name}</h2>
          <p>
            Difficulty: {t.difficulty.replaceAll('_', ' ')} · cost to unlimited use: {t.cost_to_unlimited}
          </p>
          <ul>
            {(['own_account', 'limited', 'unlimited'] as const).map((k) => (
              <li key={k}>
                {STAGE_LABEL[k]} ({t.stages[k].band.replace('_', ' ')}): <ClaimText claim={t.stages[k].time} />
                {t.stages[k].conditions.length > 0 && (
                  <ul>
                    {t.stages[k].conditions.map((c, i) => (
                      <li key={i}>
                        <ClaimText claim={c} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <ClaimList title="Composio" claims={[body.composio.today, body.composio.move_when, body.composio.own_vs_managed]} />
      <section>
        <h2>Steps</h2>
        <ol>
          {body.steps.map((s, i) => (
            <li key={i}>
              [{s.actor === 'agent' ? 'Agent can do' : s.actor === 'you' ? 'You must do' : 'Wait'} · {s.time}] <ClaimText claim={s.claim} />
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2>Requirements</h2>
        <ul>
          {body.requirements.map((r, i) => (
            <li key={i}>
              {r.item} ({r.need.replace('_', ' ')}): <ClaimText claim={r.claim} />
            </li>
          ))}
        </ul>
      </section>
      <ClaimList title="Customer-side approval" claims={body.customer_approval} />
      <ClaimList title="Gotchas" claims={body.gotchas} />
      <ClaimList title="Upcoming changes" claims={body.upcoming.map((u) => ({ ...u.claim, text: `${u.date}: ${u.claim.text}` }))} />
      <ClaimList title="Blockers" claims={body.blockers} />
      <ClaimList title="What an agent can do" claims={body.agent_can} />
      <ClaimList title="Cost" claims={body.cost} />
      <ClaimList title="Listing" claims={body.listing} />
      {meta.not_found.length > 0 && (
        <section>
          <h2>Not found</h2>
          <ul>
            {meta.not_found.map((n, i) => (
              <li key={i}>
                {n.what} Checked: {n.checked.filter(isHttp).map((u, j) => (
                  <a key={j} href={u} rel="noopener noreferrer">
                    {u}{' '}
                  </a>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
