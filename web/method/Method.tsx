// /method (spec section 8): what a guide is, the stages, the evidence levels, the guide badges, the verifier, the limits and who built this.
const DOCS_URL = 'https://github.com/GagDrag/oauth-app-readiness/blob/main/docs/';
const HANDCHECK_URL = 'https://github.com/GagDrag/oauth-app-readiness/tree/main/data/handcheck';

export default function Method() {
  return (
    <article className="method">
      <h1>How these guides are made</h1>

      <h2>What a guide is</h2>
      <p>
        A guide covers one provider. It says how hard and how slow it is to get your own OAuth app working and approved there, who does each step, what can block
        you, and whether you can start today on Composio's managed app. It keeps a short list of steps and links to the provider's own pages for the clicking,
        because those pages change often and the provider keeps them current.
      </p>

      <h2>Three stages</h2>
      <p>
        Each guide gives a time band for three stages. Your own account: your first test connection works. Limited outside use: other people can connect, but the
        provider caps, warns or throttles them. Unlimited use: anyone can connect, which means you are past the production gate. Listing in a marketplace has its
        own line, because many providers let you connect users without it.
      </p>

      <h2>Evidence levels</h2>
      <ul>
        <li>Tested by us: I did it, with an agent I directed, during one of my logged setup attempts, at GitHub, Google and Slack. Only hand-checked guides can hold this level.</li>
        <li>Docs say: an official provider or Composio page says so, and the guide stores the quote.</li>
        <li>Community reports: a forum thread, issue or blog post says so.</li>
        <li>Unverified: no source found supports it.</li>
      </ul>
      <p>
        The live agent can give the last three levels and never Tested by us. When it cannot find something, the guide says "not found" and lists the pages it
        checked.
      </p>

      <h2>Guide badges</h2>
      <ul>
        <li>
          Hand-checked: agents, directed by a person, read each claim against its cited sources, mostly the provider's own docs, and corrected what the
          sources did not support. Every change is logged with its before and after in{' '}
          <a href={HANDCHECK_URL} rel="noopener noreferrer">
            data/handcheck/
          </a>{' '}
          in the repository. Each claim keeps its own evidence level, so a hand-checked guide can still hold Community reports and Unverified claims. It is
          not the same as Tested by us, which comes only from a real setup attempt.
        </li>
        <li>
          Agent draft, not hand-checked: the live agent wrote the guide, either when someone asked for the app on this site or in a batch over the
          most-requested apps, and no person checked it against the sources. The verifier re-checked the claims it could, and the guide shows how many were
          confirmed. The newest run of the agent cleared 7 of the 9 checks of my own eval bar (78%), which is stricter than the brief; it missed key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed. Every run is on <a href="/report">the report</a>.
        </li>
      </ul>

      <h2 id="verifier">The verifier</h2>
      <p>
        After a guide is written, a second pass re-fetches up to 10 cited pages and checks that the page supports the claim. A claim the page does not support drops
        to Unverified and is marked downgraded, or disputed when the page says the opposite. The verifier can lower a level and cannot raise one, so a claim never
        looks better supported than its source. On a new guide you may see claims marked "checking" change after the guide appears; a claim the verifier did not reach reads "not checked", and "could not re-check" means the page did not load or no longer shows the quote. The verified share,
        shown as "N of M", counts the claims the verifier confirmed.
      </p>

      <h2>Limits on this site</h2>
      <p>
        Anyone can generate a guide without an account, and every run pays for model calls. So a bot check guards the form, each IP address can start 20 new guides a
        day, a guide is reused for 30 days, and generation stops for the day once spending reaches a daily spending cap. Guides that already exist always load.
      </p>

      <h2>Who built this</h2>
      <p>
        I designed and ran this project. I chose the problem framing, the evidence levels, the eval bar and the spend limits, and I decided the product
        questions that changed the result. A team of Claude Code agents did the research, code and checks, working from written specs: I approved the product
        spec, the tickets and the working rules; inside those, an orchestrating agent wrote each worker's brief from my instructions and ruled on smaller
        questions, and one of its rulings was wrong (see <a href={`${DOCS_URL}how-i-used-agents.md`}>docs/how-i-used-agents.md</a>). Most merged pull requests had an independent
        reviewer agent; the rest were test-merged only, and the README names the main ones. The agent briefs and tickets are kept out of the repo for length and are available on request.
      </p>
      <p>Five of the calls I made, each with its record:</p>
      <ul>
        <li>The scope: a guide for deciding, not a click-by-click walkthrough (<a href={`${DOCS_URL}adr/0001-decision-guide-not-walkthrough.md`}>ADR 0001</a>).</li>
        <li>Evidence levels are set by code from the sources a claim cites, and only our own setup attempts can give Tested by us (<a href={`${DOCS_URL}adr/0004-evidence-levels-and-rules.md`}>ADR 0004</a>).</li>
        <li>
          Not shipping round 2's coverage prompt or round 3's two research calls: agents built and measured both and recommended against shipping them, and I
          agreed. The coverage prompt stated more key
          facts but cost more and lowered the verified share (<a href={`${DOCS_URL}measurements/t16-round2.md`}>round 2</a>); round 3 doubled the cost per guide for a gain too
          small to call real (<a href={`${DOCS_URL}measurements/t16-round3.md`}>round 3</a>).
        </li>
        {/* Source of 87: data/batch/list.json and docs/measurements/t17.md (87 of 87 written). */}
        <li>
          The 87 drafts from the batch went up labelled "Agent draft, not hand-checked", although the agent has not yet cleared every check of my eval bar (<a href={`${DOCS_URL}adr/0012-batch-runs-without-the-eval-gate.md`}>ADR 0012</a>).
        </li>
        <li>
          Every guide with a managed app warns that moving to your own OAuth app makes every connected user reconnect: the decision is{' '}
          <a href={`${DOCS_URL}adr/0001-decision-guide-not-walkthrough.md`}>ADR 0001</a>, the finding is <a href={`${DOCS_URL}research/composio-auth.md`}>the Composio auth research</a>.
        </li>
      </ul>
    </article>
  );
}
