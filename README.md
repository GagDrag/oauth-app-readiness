# OAuth app readiness guides

Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev
Source: https://github.com/GagDrag/oauth-app-readiness

> **TO FILL (owner): repo visibility** (public at submission, ADR 0008).

Before an agent builder's users can connect an app such as Gmail, the builder may need their own OAuth app at the provider, approved. This site tells them, per provider, how hard and how slow that is, what the provider asks for, which steps an agent can do, and when to leave Composio's managed app. The library has 101 apps: 13 hand-checked guides and 88 agent drafts (87 from one batch run, 1 from a live run). For any other app, the live agent writes a guide while you watch, in about 40 seconds for about 0.20 USD (medians, [t27.md](docs/measurements/t27.md)).

![The home page: the scope line, the search box and the 13 hand-checked guides, with Xero's "pages unreadable" note](docs/screenshots/home-1280.png)
The home page. A note beside a low verified count says why, as on Xero.

![GitHub's verdict card: Self-serve, three stages with one short sentence each, and the Composio box with a Start today link](docs/screenshots/github-card-1280.png)
GitHub's verdict card. "Our attempt took about 14 minutes to an active test connection" comes from our own setup attempt and is "Tested by us" further down the page ([at 390 px](docs/screenshots/github-card-390.png)).

![The top of /report: the box that starts "The bar is our own", with 7 of 9 checks passing, then what checking the guides changed](docs/screenshots/report-top-1280.png)
The top of /report: the eval fails 2 of 9 checks, and the hand-checks logged 376 corrections.

![A run in progress: three phases, the counts, and the guide already on screen while its sources are checked](docs/screenshots/live-checking-1280.png)
A live run, from the e2e suite's recorded sample on a local stack, not the live site (sample numbers). The guide shows while the sources are checked. When the run ends a banner gives the time, the cost and the confirmed count ([done banner](docs/screenshots/live-done-1280.png)).

## What you asked, and where it is

| You asked for | Where it is |
|---|---|
| A library of guides, goal 100 | [Home](https://oauth-app-readiness.ojassuniljoshi.workers.dev): 13 hand-checked guides, then 88 marked "Agent draft, not hand-checked" |
| Apps with different setup challenges | [GitHub](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/github) (self-serve), [Slack](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/slack) (review for public use), [Gmail](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/gmail) (heavy review, paid assessment) |
| Any app, researched live into a shareable guide | "App name or URL" on the home page; each guide has its own link |
| How hard, how long, requirements, agent or you | The verdict card: difficulty, cost, three stages each with a time band and one short sentence, and what to use on Composio today. Each step says "Agent can do", "You must do" or "Wait" |
| What to do when blocked | Each guide's Blockers section, and the customer-side approvals |
| Tested, sourced or uncertain | An evidence level on every claim, set by code; a verifier re-reads the sources ([/method](https://oauth-app-readiness.ojassuniljoshi.workers.dev/method)). 12 claims in the GitHub guide are "Tested by us", from a real setup attempt |
| A sample checked against real sources | [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report): 621 logged hand-checks, 234 confirmed, 376 corrected, 11 could not be verified |
| Agents attempting the setup | GitHub: the agent registered the OAuth app, saved Composio's auth config, started the test connection and deleted everything after. By our rule it does not sign in or handle secrets, so I signed in, made the client secret, pasted the client ID and secret into Composio's form and clicked Authorize. It took about 14 minutes from the Composio form to an active test connection, 19 with the sign-in and cleanup, waits for me left out ([field notes](data/field-notes/github.json)). **TO FILL (owner): Google and Slack.** |
| Thoughtful use of agents | [How I used agents](#how-i-used-agents) |
| A focused scope, and why | A guide for deciding, not a click-by-click walkthrough ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)) |
| Repo, short README, no credentials | This file; [scripts/secret-scan.sh](scripts/secret-scan.sh) |

## Also built

- An eval against the hand-checked guides, every run on /report, failures included.
- A verifier that can only lower a claim's level.
- Copy agent brief: the steps as a prompt for your own agent, with a STOP wherever a person is needed.
- A Composio box on each guide, with the cost of leaving the managed app.
- Spend guards: a bot check, 10 runs per IP a day, a 10 USD daily cap.
- A red-team of 10 apps from outside every list.

## Where it stands

Agents I directed checked the 13 hand-checked guides against their sources; the verifier confirms 461 of their 641 sourced claims.

The 87 drafts came from one batch run of main's agent as of eval run 3, unedited: 87 of 87 written for 16.11 USD, a median of 0.17 USD and 39 s each to the end of the verifier ([t17.md](docs/measurements/t17.md)). After a fix to its quote check, the verifier re-checked the 320 claims it had marked "could not re-check": 1,437 of the drafts' 2,218 sourced claims are now confirmed, a median of 70.4% per draft, with 16 drafts under half. With the one live-run guide, Procore, /report counts 88 drafts: 1,446 of 2,252 confirmed, 17 under half. A low share often means a page the verifier cannot read, or a claim citing the wrong page.

In the red-team, 8 of 10 unlisted apps got a guide at the first try, 9 after one retry ([docs/redteam.md](docs/redteam.md)).

## How far to trust a guide

The eval is my own bar, stricter than the brief: 9 checks against the 13 hand-checked guides, all in one run. No agent has passed. The agent that wrote the drafts got the difficulty right on 11 of 13 and stated 27 of 65 key facts, against 46 needed ([t16.md](docs/measurements/t16.md)). So read a draft as a list of what to check.

The live agent is the hybrid from [PR #42](https://github.com/GagDrag/oauth-app-readiness/pull/42). When the first research answer has five or more claim lines and none cited, a retry asks for exact quotes that code checks against the pages read. In eval run 5 it passed 7 of 9 checks and failed on key facts (23 of 65) and stage bands (31 of 38, against 32) ([t27.md](docs/measurements/t27.md)).

My merge rule for the hybrid asked for at least run 3's 27 key facts. On the same 11 apps it stated 22, so it failed my rule. I merged it anyway. The same unchanged first request on 9 apps fell from 20 to 15 key facts between two runs, so the t27 report could not tell the gap from noise, and I agreed. The hybrid also had no run end without a guide (13 eval apps, plus 4 direct runs of Twitch and Beeminder, which had failed runs in the red-team), 0 contradictions and 31 of 38 bands, against 28. Two limits stay: one run of each agent cannot settle a 5-fact gap, and a first answer with one cited line gets no retry, so LinkedIn's run-5 guide has 1 sourced claim of 27. Every run in full: [docs/evidence.md](docs/evidence.md).

## How I used agents

I designed and ran this project. I chose the problem framing, the evidence levels, the eval bar and the spend limits, and I decided the product questions that changed the result. A team of Claude Code agents did the research, code and checks, working from written specs: I approved the product spec, the tickets and the working rules; inside those, an orchestrating agent wrote each worker's brief from my instructions and ruled on smaller questions, and one of its rulings was wrong (see [docs/how-i-used-agents.md](docs/how-i-used-agents.md)). Pull requests #1 to #8 each had an independent reviewer agent. From #9 to #38, 17 of 29 went in on tests alone, among them the auth config fix to all 13 guides (#9), the agent brief rules (#10, #11), the writer-prompt fixes (#13), the 360 px layout fix (#14), worker changes (#17, #23, #25) and the daily-cap clamp (#31). From #39 on, every pull request had a reviewer except the 87 drafts (#44) and the worker specs (#54 and #59, docs only). In all, 20 of the 58 merged pull requests had no reviewer and 38 had one. The drafts were checked another way. The verifier ran over all 87, and each is labelled "Agent draft, not hand-checked". A separate agent spot-checked 5 of them, 50 checks: 28 supported, 8 partly, 12 not supported and 2 contradicted. The later re-verify of 320 claims (#49) had a reviewer. The specs are in [docs/agents/specs/](docs/agents/specs/).

> **TO FILL (owner): recount the merged pull requests before submission.** Today: 58 merged, 38 reviewed, 20 test-merged only, not counting this pull request.

Five calls that changed the result:

1. A guide for deciding: click-by-click pages exist and go stale fastest ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)).
2. Code sets evidence levels from citations, so the agent cannot claim a test ([ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)).
3. Not shipping research rounds 2 and 3. Agents measured both: more cost (up to 0.56 USD a guide) for a gain within noise. They advised against shipping, and I agreed ([t16-round2.md](docs/measurements/t16-round2.md), [t16-round3.md](docs/measurements/t16-round3.md)).
4. Publishing the 87 drafts labelled, the failed eval in view ([ADR 0012](docs/adr/0012-batch-runs-without-the-eval-gate.md)).
5. The reconnect warning: leaving the managed app makes every user reconnect ([composio-auth.md](docs/research/composio-auth.md)), so start the provider's review early ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)).

What reviews caught and missed, and other decisions: [docs/how-i-used-agents.md](docs/how-i-used-agents.md).

## Limits

- 16 drafts have under half their claims confirmed; Vercel's 28 cite one page that does not hold them.
- Only the GitHub guide has "Tested by us" claims (12, from one setup attempt). **TO FILL (owner): Tested by us, after Google and Slack.**
- The number guard checks numbers only.
- Pages that need JavaScript or block bots are often unreadable (Xero: 25 of 62 confirmed).
- 10 runs per IP a day, failures included. A failed run still costs money (0.24 to 0.34 USD seen so far), and the page does not show what it cost.
- Guides are dated snapshots.

## Setup

Node 22.12 or later; no accounts needed locally. The site and API are one Cloudflare Worker; the agent is a separate Node function, because a Worker on the free plan gets 10 ms of CPU a request and the agent needed up to 305 ms ([ADR 0011](docs/adr/0011-agent-run-on-vercel.md)).

1. `npm ci`
2. Copy `.dev.vars.example` to `.dev.vars`. To browse, use Cloudflare's Turnstile test keys (`TURNSTILE_SITE_KEY=1x00000000000000000000AA`, `TURNSTILE_SECRET=1x0000000000000000000000000000000AA`) and any text for `IP_SALT` and `RUN_SECRET`. `ANTHROPIC_API_KEY` is needed only to generate a guide.
3. `npx wrangler d1 migrations apply guides_db --local`, then `npm run load:local`.
4. In two terminals, `npm run dev:fn` (the agent) and `npm run dev` (the site). Open http://localhost:5173.

Deploy the function prebuilt (`npm run build:fn`, then `npx vercel deploy --prebuilt --prod --yes`) so Vercel never gets `.dev.vars`. Tests: `npm test`, `npm run typecheck`, `bash scripts/secret-scan.sh`, and `npx playwright install chromium` then `npm run e2e` ([docs/e2e.md](docs/e2e.md)). Cap the eval, which spends real money: `npx tsx --env-file=.dev.vars eval/run.ts --max-usd 4`.

## Tests and checks

| Check | Result | Source |
|---|---|---|
| Unit tests | 785 passed, 43 files | `npm test` at main d747bd0 |
| Typecheck and build | Clean; build passes | `npm run typecheck`, `npm run build` at d747bd0 |
| Browser suite, deployed site | 86 passed, 20 skipped, 0 failed (5.9 min). 20 skipped: 14 tests that run at one viewport only, and the 3 specs that spend money or need a redeploy (5, 6, 7, which need `E2E_LIVE=1`) | `npm run e2e` from d747bd0 against the live site ([docs/e2e.md](docs/e2e.md)) |
| Eval, newest run (run 5, the live agent) | Fail: 7 of 9 checks pass. Stage bands 31 of 38 (need 32), key facts 23 of 65 (need 46). The agent does not meet my own bar | [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report), [data/report.json](data/report.json) |
| Red-team, 10 apps from outside every list | 8 of 10 got a guide at the first try, 9 after one "Try again" | [docs/redteam.md](docs/redteam.md) |
| Fresh clone | Pass: clone to a running site in about 1.5 minutes of commands, at 74b3e02 (7 December 2026); the first pass was 2.2 minutes at 5133a56 | [docs/fresh-clone.md](docs/fresh-clone.md) |
| Secret scan | Clean: the working tree and all 280 commits on origin | `bash scripts/secret-scan.sh` at 74b3e02, history scan in [docs/fresh-clone.md](docs/fresh-clone.md) |

Fresh-clone test and full-history secret scan re-run from commit 74b3e02: [docs/fresh-clone.md](docs/fresh-clone.md).
