# OAuth app readiness guides

Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev
Source: https://github.com/GagDrag/oauth-app-readiness

> **TO FILL (owner): repo visibility.** Public yet? ADR 0008 makes it public at submission, after the secret scan and my OK.

A developer building an agent on Composio wants their users to click "Connect Gmail". Behind that button is an OAuth app at the provider, and nobody says up front whether getting it approved takes an hour or months. This site answers that for each provider: how hard it is, how long it takes including the review wait, what the provider asks for, which steps an agent can do, and when to leave Composio's managed app for your own. The library has 100 apps: 13 hand-checked guides and 87 labelled agent drafts. For any other app, an agent researches it while you watch and writes a guide you can share, in about 40 seconds for about 0.20 USD ([t27.md](docs/measurements/t27.md)).

> **TO FILL (owner): screenshots** of the home page, a verdict card and a live run, re-shot after the new UI is deployed.

## What you asked, and where it is

| You asked for | Where it is |
|---|---|
| A library of guides, goal 100 | [Home](https://oauth-app-readiness.ojassuniljoshi.workers.dev): 100 apps, the 13 hand-checked first, then 87 marked "Agent draft, not hand-checked" with their verified share ([t17.md](docs/measurements/t17.md)) |
| A few apps with different setup challenges | [GitHub](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/github) is self-serve, [Slack](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/slack) needs a review for public use, [Gmail](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/gmail) a heavy review with a paid security assessment |
| Any app, researched live into a guide you can share | Type it into "App name or URL" on the home page. You watch the searches and pages, then the guide opens at its own link, with Copy as Markdown |
| How hard, how long, the requirements, what an agent can do | The verdict card gives the difficulty, a time band for each of three stages and the cost to reach unlimited use. Each step says "Agent can do", "You must do" or "Wait" |
| What was tested, what sources support, what is uncertain | Every claim has an evidence level that code sets from its citations. A verifier re-reads the cited pages, and a "Not found" list names what the research missed ([/method](https://oauth-app-readiness.ojassuniljoshi.workers.dev/method)) |
| A sample checked against sources or setup attempts | [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report): 612 hand-checks, 232 confirmed, 369 corrected, 11 could not verify ([data/handcheck/](data/handcheck/)). **TO FILL (owner): setup attempts at GitHub, Google and Slack** |
| A focused scope, and why | A guide for deciding instead of a click-by-click walkthrough ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md), [docs/problem.md](docs/problem.md)) |
| Live site, repo, short README, no credentials | The links above, this file, and [scripts/secret-scan.sh](scripts/secret-scan.sh) |

## And beyond

- An eval of the live agent against the 13 hand-checked guides. Every run is on /report, failures included.
- A verifier that re-reads each cited page and can only lower a claim's level.
- Copy agent brief: the steps as a prompt for your own agent, with a STOP line wherever a person or a wait is needed ([ADR 0006](docs/adr/0006-agent-brief-per-guide.md)).
- A Composio box on each guide: whether to start on the managed app, when to move to your own, and what moving costs (every connected user reconnects).
- Spend guards on a public form with no login: a bot check, 10 runs per IP a day and a 10 USD daily cap.
- A red-team of 10 apps from outside every list ([docs/redteam.md](docs/redteam.md)).

## Where it stands

Agents I directed read the 13 hand-checked guides claim by claim against their sources, and every change is logged with its before and after. The verifier confirms 463 of their 644 sourced claims ([data/guides/](data/guides/)).

The 87 drafts came from one batch run: 87 of 87 written for 16.11 USD, a median of 0.17 USD and 39 s each ([t17.md](docs/measurements/t17.md)). "Agent draft, not hand-checked" means the agent wrote it, the verifier re-checked the claims it could, and nobody fixed anything by hand. Its "N of M claims confirmed" counts the stated claims the verifier confirmed. It says nothing about facts the guide left out.

After a fix to the verifier's quote check, I re-checked the 320 draft claims it had marked "could not re-check". 1,437 of the drafts' 2,218 sourced claims are now confirmed, a median of 70.4% per draft, and 16 drafts are still under half ([t17.md](docs/measurements/t17.md)). A low share often comes from a page the verifier cannot read or a claim that cites the wrong page; the claim itself may be right. A spot check of 50 claims in 5 drafts found 28 supported, 8 partly, 12 unsupported and 2 contradicted.

The red-team put 10 apps that are on no list through the live flow on a local copy. 8 got a guide on the first try and 9 after one "Try again", in a median of 29.1 s for 0.15 USD ([docs/redteam.md](docs/redteam.md)). Twitch failed twice with "The research found no sources this time". The agent I merged afterwards wrote a guide on all 4 direct runs of Twitch and Beeminder ([t27.md](docs/measurements/t27.md)).

## How far to trust a guide

The eval is my own bar, stricter than the brief. The live agent writes a guide for each of the 13 hand-checked apps, and 9 checks must all hold in one run. It has never passed. Run 5 measured the agent I chose to ship ([PR #42](https://github.com/GagDrag/oauth-app-readiness/pull/42)) and passed 7 checks: every app got a guide, none claimed "Tested by us", the difficulty was right on 12 of 13, no key fact was contradicted, the median verified share was 76.9%, and the median guide cost 0.199 USD and took 40.5 s. It stated 23 of 65 key facts against the 46 needed, and its stage times matched on 31 of 38 against 32 ([t27.md](docs/measurements/t27.md)). So a draft gets the difficulty right and misses specific facts, such as an install cap or a stated review time. Use it as a list of what to check.

I published every run, labelled the drafts and kept the hand-checked guides as the trusted ones. I tried two deeper research rounds and shipped neither. Then I merged a hybrid: research runs as before, and when it comes back with no citation, the retry asks for exact quotes that code checks against the pages the run read.

A single run is noisy. The same first request on the same 9 apps stated 20 key facts in run 3 and 15 in run 5, so a 5-fact gap between two runs proves nothing either way. I accepted that reading and merged the hybrid because it removed the runs that ended with no guide, had 0 contradictions and matched more stage bands (31 of 38, against 28 in run 3).

A known limit: the retry fires only when the first answer has no citation at all. In run 5, LinkedIn's first answer had one cited line, so no retry ran and its guide has 1 sourced claim out of 27.

Levels, the verifier's rules, the judge and the research rounds in full: [docs/evidence.md](docs/evidence.md).

## How I used agents

I made the product and evidence decisions; agents did the volume. I chose the scope, the three-stage model, the evidence rules and the pass bar for the agent, and I made the calls when the evidence was mixed. A team of AI coding and research agents did the reading, the code and the first checks, and an independent reviewer agent checked each change before I merged it. The specs I approved for them are in [docs/agents/](docs/agents/).

Five calls that changed the result:

1. Scope. I chose a guide for deciding over a click-by-click walkthrough, because Composio and the providers already publish those pages and they go stale fastest ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)).
2. Levels set by code. Code sets each claim's level from its citations, so the agent cannot claim a test it never ran. None of the five eval runs found one ([ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)).
3. Not shipping research rounds 2 and 3. Round 2 lifted stated facts from 3 to 7 of 15 on three apps, but 2 of its 5 requests lost their citations and two apps cost 0.47 and 0.49 USD. Round 3 cost 0.42 and 0.56 USD for a gain within noise ([t16-round2.md](docs/measurements/t16-round2.md), [t16-round3.md](docs/measurements/t16-round3.md)).
4. Publishing the drafts. The eval gate is my bar, and the brief asks for a library, so I published the 87 drafts with a label and kept the failed eval in view rather than leave 87 empty rows ([ADR 0012](docs/adr/0012-batch-runs-without-the-eval-gate.md)).
5. The reconnect warning. Tokens belong to a client ID, so leaving Composio's managed app makes every connected user reconnect ([composio-auth.md](docs/research/composio-auth.md)). I kept that cost on every guide with a managed app, because it decides when to start the provider's review.

I ran the team in Orca with Claude Code. A master session wrote no code: it turned my decisions into specs ([docs/agents/specs/](docs/agents/specs/)) and brought me every call outside the rules I had set. Builders worked on their own branches, and each spec that spends API money has a cap. Every pull request got a fresh reviewer agent told to make the change lie and to break its rules on purpose. That review caught a step order in all 13 guides that Composio does not allow ([PR #9](https://github.com/GagDrag/oauth-app-readiness/pull/9)), holes in the number guard ([PR #19](https://github.com/GagDrag/oauth-app-readiness/pull/19)) and a deploy command that would have uploaded the API key ([PR #21](https://github.com/GagDrag/oauth-app-readiness/pull/21)). What it missed: [docs/how-i-used-agents.md](docs/how-i-used-agents.md).

## Key decisions

Besides the five calls:

- Three stages: your own account, limited outside use, unlimited use. The clock stops at the production gate, and a marketplace listing gets its own line ([ADR 0002](docs/adr/0002-clock-two-ends-at-production-gate.md), [ADR 0010](docs/adr/0010-three-stages-and-schema-additions.md)).
- Two model calls with a claim table between them. Research writes one fact per line with its citations. The writer has no tools and cites claim ids, and a number guard drops numbers the claims do not hold ([spec section 6](docs/spec.md)).
- The guide shows first and the verifier runs after, so a claim can drop a level while you read. I took that for a fast first view ([ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)).
- The agent runs on Vercel. Workers Free allows 10 ms of CPU a request; with the agent inside I measured 29 to 305 ms, and now 2 to 4 ms ([ADR 0011](docs/adr/0011-agent-run-on-vercel.md), [cpu.md](docs/measurements/cpu.md)).
- Each run reserves 0.60 USD when it starts, so parallel runs cannot pass the daily cap. A hand-checked guide is never re-run, and a draft is reused for 30 days ([ADR 0007](docs/adr/0007-spend-limits.md), [worker/limits.ts](worker/limits.ts)).

## Limits

- The agent fails my eval and states about a third of the key facts (23 of 65).
- 16 drafts have under half their claims confirmed. Vercel's 28 claims cite one page that does not hold them.
- A first research answer with only a few citations ships as it is (LinkedIn, above).
- **TO FILL (owner): Tested by us.** No claim has this level until the setup attempts are logged.
- The number guard checks numbers only. The verifier checks other sentences against their quotes.
- Docs that need JavaScript or block bots are read only sometimes (Xero: 25 of 62 confirmed).
- 10 runs per IP a day, failures and "Try again" included. A failed run can cost up to 0.24 USD and shows no cost.
- Guides are a snapshot, dated by their "checked" date.

## Setup

Node 22.12 or later. Running it locally needs no Cloudflare, Vercel or Anthropic account. The site and API are one Cloudflare Worker; the agent is a separate Node function.

1. `npm ci`
2. Copy `.dev.vars.example` to `.dev.vars`. To browse, use Cloudflare's public Turnstile test keys (`TURNSTILE_SITE_KEY=1x00000000000000000000AA`, `TURNSTILE_SECRET=1x0000000000000000000000000000000AA`) and any text for `IP_SALT` and `RUN_SECRET`. `ANTHROPIC_API_KEY` is needed only to generate a guide.
3. `npx wrangler d1 migrations apply guides_db --local`, then `npm run load:local` to load the 100 guides.
4. In two terminals, `npm run dev:fn` (the agent, http://localhost:8788/api/run) and `npm run dev` (the site). Open http://localhost:5173.

To deploy the function to your own Vercel project, build it first so Vercel never gets the source or `.dev.vars`: `npm run build:fn`, then `npx vercel deploy --prebuilt --prod --yes`.

Tests: `npm test` (unit, no API calls), `npm run typecheck`, `bash scripts/secret-scan.sh`, and `npm run e2e` (browser tests against the live site at 360 and 1280 px, after `npx playwright install chromium`; see [docs/e2e.md](docs/e2e.md)). The eval spends real money, so cap it: `npx tsx --env-file=.dev.vars eval/run.ts --max-usd 4`.

> **TO FILL (owner): final test table** (unit, browser, eval) from the commit that ships.
