# OAuth app readiness guides

Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev
Source: https://github.com/GagDrag/oauth-app-readiness

This repo was private while I built it. I made it public for the submission after the secret scan of the full history recorded in docs/fresh-clone.md.

Before an agent builder's users can connect an app such as Gmail, the builder may need their own OAuth app at the provider, approved. This site tells them, per provider, how hard and how slow that is, what the provider asks for, which steps an agent can do, and when to leave Composio's managed app. The library has 103 apps: 13 hand-checked guides and 90 agent drafts (87 from one batch run, 3 from live runs). For any other app, the live agent writes a guide while you watch, in about 40 seconds for about 0.20 USD (medians, [t27.md](docs/measurements/t27.md)).

## The brief, what is delivered, and the extra bar I set

> **1. What the brief asked for, and where it is** ([the brief](docs/TASK.md))
>
> | You asked for | Where it is |
> |---|---|
> | A library of guides, goal 100 | [Home](https://oauth-app-readiness.ojassuniljoshi.workers.dev): 13 hand-checked guides, then 90 marked "Agent draft, not hand-checked" |
> | Apps with different setup challenges | [GitHub](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/github) (self-serve), [Slack](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/slack) (review for public use), [Gmail](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/gmail) (heavy review, paid assessment) |
> | Any app, researched live into a shareable guide | "App name or URL" on the home page; each guide has its own link |
> | How hard, how long, requirements, agent or you | The verdict card: difficulty, cost, three stages each with a time band and one short sentence, and what to use on Composio today. Each step says "Agent can do", "You must do" or "Wait" |
> | What to do when blocked | Each guide's Blockers section, and the customer-side approvals |
> | Tested, sourced or uncertain | An evidence level on every claim, set by code; a verifier re-reads the sources ([/method](https://oauth-app-readiness.ojassuniljoshi.workers.dev/method)). 29 claims are "Tested by us", from real setup attempts: 12 in the GitHub guide, 9 in Gmail's, 8 in Slack's. "Tested by us" means me and the agents I directed, in a logged setup attempt. |
> | A sample checked against real sources | [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report): 625 logged hand-checks, 236 confirmed, 378 corrected, 11 could not be verified |
> | Agents attempting the setup | GitHub: the agent registered the OAuth app, saved Composio's auth config, started the test connection and deleted everything after. By our rule it does not sign in or handle secrets, so I signed in, made the client secret, pasted the client ID and secret into Composio's form and clicked Authorize. It took about 14 minutes from the Composio form to an active test connection, 19 with the sign-in and cleanup, waits for me left out ([field notes](data/field-notes/github.json)). Google (Gmail) and Slack, 8 December: the agent did most of the portal work, the test connection and the cleanup; I signed in, handled the terms and the email addresses, copied the client ID and secret and approved consent. About 35 minutes each, with some of my time not counted. Two gaps: I approved Google's consent screen before the agent had read it, so any unverified-app warning or testing-mode text on it was not recorded and is not "Tested by us"; and the Slack attempt ran in a developer sandbox, so what it showed is one sandbox on one day. Steps, minutes and what was left behind: [docs/evidence.md](docs/evidence.md) ([Gmail notes](data/field-notes/gmail.json), [Slack notes](data/field-notes/slack.json)). |
> | Thoughtful use of agents | [How I used agents](#how-i-used-agents) |
> | A focused scope, and why | A guide for deciding, not a click-by-click walkthrough ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)) |
> | Repo, short README, no credentials | This file; [scripts/secret-scan.sh](scripts/secret-scan.sh) |
>
> **2. What is delivered.** Every ask in the brief is met, one with a limit: live generation for an unfamiliar app. In the red-team, 8 of 10 apps from outside every list got a guide at the first try, 9 after one "Try again"; Twitch got none in that test ([docs/redteam.md](docs/redteam.md)). A later live run on 7 December saved a Twitch guide (Live generation, under [Tests and checks](#tests-and-checks)). The library has 103 apps: 13 hand-checked guides and 90 agent drafts, each labelled "Agent draft, not hand-checked". The live agent writes a guide for any other app in a median of about 40 seconds for about 0.20 USD ([t27.md](docs/measurements/t27.md)). The checked sample is 625 logged hand-checks: 236 confirmed, 378 corrected and 11 that could not be verified ([data/report.json](data/report.json)). 29 claims are "Tested by us", from setup attempts on GitHub, Google and Slack.
>
> **3. The extra quality bar I set, beyond the brief.** The newest run cleared 7 of the 9 checks of my own bar (78%). The two it missed: key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed. No agent has cleared all 9 checks yet. This is an extra measure I added to compare agent drafts with the hand-checked guides; the brief does not ask for it. The two missed checks count agreement with the hand-checked guides: key facts counts how many of the 65 facts the hand checks found a draft states, and stage bands counts the stages whose time band is the same as the hand-checked guide's or one apart. So a missed check does not mark a guide as wrong. Wrong facts are counted by a separate check, key facts contradicted: 0 in the newest run, against at most 2 allowed. It means a draft states fewer of the facts a hand check found, and its time bands differ more often, which is why drafts are labelled and show their verified share.
>
> **Why the bar is not fully met yet.** The bar compares the agent's guides for 13 apps, on screen in a median of 40.5 seconds each in the newest run, with the guides I checked by hand for the same apps, and a run passes only when all 9 checks hold in that one run. When an agent read every key fact that run 2 did not state, 26 of the 41 sat on a provider page the research never searched or fetched, such as a stated review time or a clause in the terms; the 8 research calls recorded then made a median of 1.5 searches and 1 successful fetch each. Runs also vary: the same first request on 9 apps stated 20 key facts in one run and 15 in the next. One try at deeper research, on 3 apps, raised the key facts stated there from 3 to 7 of 15 by the measuring agent's count, but with retries it cost 0.47 to 0.49 USD and 66 to 70 seconds a guide on 2 of them, and the verified share fell, so it was not shipped. What might get there, not yet tried or measured: deeper research per app that does not cost the verified share, or feeding setup-attempt findings back to the agent. Until an agent clears all 9 checks, the bar is a target that sets the label: any guide not checked by hand is shown as "Agent draft, not hand-checked", with its verified share, so a reader knows what to check. The measurements: [t16-round2.md](docs/measurements/t16-round2.md) (research coverage), [t27.md](docs/measurements/t27.md) (run 5), [ADR 0012](docs/adr/0012-batch-runs-without-the-eval-gate.md) (the label).

![The home page: the scope line, the search box with the line "You can start 20 new guides a day. 20 left today.", and the 13 hand-checked guides, with Xero's "pages unreadable" note](docs/screenshots/home-1280.png)
The home page on 8 December 2026: 103 apps, a scope line that names GitHub, Google and Slack, and a line under the search box with the new guides left today. A note beside a low verified count says why, as on Xero.

![GitHub's verdict card: Self-serve, three stages with one short sentence each, and the Composio box with a Start today link](docs/screenshots/github-card-1280.png)
GitHub's verdict card. "Our attempt took about 14 minutes to an active test connection" comes from our own setup attempt and is "Tested by us" further down the page ([at 390 px](docs/screenshots/github-card-390.png)).

![The top of /report: the box that starts "The bar is my own", the line "The newest run cleared 7 of the 9 checks of my own bar (78%)" with the two checks it missed and their numbers, the paragraph on why the bar is not fully met yet, then what checking the guides changed](docs/screenshots/report-top-1280.png)
The top of /report at this commit, taken on a local stack from the bundled report data: the newest eval run, from 7 December, cleared 7 of the 9 checks and missed key facts and stage bands, then why the bar is not fully met yet and what the hand-checks changed.

![A run in progress: three phases, the counts, and the guide already on screen while its sources are checked](docs/screenshots/live-checking-1280.png)
A live run, from the e2e suite's recorded sample on a local stack, not the live site (sample numbers). The guide shows while the sources are checked. When the run ends a banner gives the time, the cost and the confirmed count ([done banner](docs/screenshots/live-done-1280.png)).

## Also built (beyond the brief)

- An eval against the hand-checked guides, every run on /report, failures included.
- A verifier that can only lower a claim's level.
- Copy agent brief: the steps as a prompt for your own agent, with a STOP wherever a person is needed.
- A Composio box on each guide, with the cost of leaving the managed app.
- Spend guards: a bot check, 20 runs per IP a day, a 10 USD daily cap.
- A red-team of 10 apps from outside every list.

## Where it stands

Agents I directed checked the 13 hand-checked guides against their sources; the verifier confirms 461 of their 639 sourced claims.

The 87 drafts came from one batch run of main's agent as of eval run 3, unedited: 87 of 87 written for 16.11 USD, a median of 0.17 USD and 39 s each to the end of the verifier ([t17.md](docs/measurements/t17.md)). After a fix to its quote check, the verifier re-checked the 320 claims it had marked "could not re-check": 1,437 of the drafts' 2,218 sourced claims are now confirmed, a median of 70.4% per draft, with 16 drafts under half. With the three live-run guides (Procore, Twitch and Coinbase), /report counts 90 drafts: 1,468 of 2,284 confirmed, 17 under half. A low share often means a page the verifier cannot read, or a claim citing the wrong page.

In the red-team, 8 of 10 unlisted apps got a guide at the first try, 9 after one retry ([docs/redteam.md](docs/redteam.md)).

## How far to trust a guide

The eval is my own bar, stricter than the brief: 9 checks against the 13 hand-checked guides, all in one run. The newest run cleared 7 of the 9 checks of my own bar (78%). The two it missed: key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed. The agent that wrote the drafts got the difficulty right on 11 of 13 and stated 27 of 65 key facts, against 46 needed ([t16.md](docs/measurements/t16.md)). So read a draft as a list of what to check.

Why the bar is not fully met yet, and what has been tried: [the extra quality bar](#the-brief-what-is-delivered-and-the-extra-bar-i-set), part 3.

The live agent is the hybrid from [PR #42](https://github.com/GagDrag/oauth-app-readiness/pull/42). When the first research answer has five or more claim lines and none cited, a retry asks for exact quotes that code checks against the pages read. Eval run 5, on 7 December, measured it: that is the newest run above ([t27.md](docs/measurements/t27.md)).

My merge rule for the hybrid asked for at least run 3's 27 key facts. On the same 11 apps it stated 22, so it failed my rule. I merged it anyway. The same unchanged first request on 9 apps fell from 20 to 15 key facts between two runs, so the t27 report could not tell the gap from noise, and I agreed. The hybrid also had no run end without a guide (13 eval apps, plus 4 direct runs of Twitch and Beeminder, which had failed runs in the red-team), 0 contradictions and 31 of 38 bands, against 28. Two limits stay: one run of each agent cannot settle a 5-fact gap, and a first answer with one cited line gets no retry, so LinkedIn's run-5 guide has 1 sourced claim of 27. Every run in full: [docs/evidence.md](docs/evidence.md).

## How I used agents

I designed and ran this project. I chose the problem framing, the evidence levels, the eval bar and the spend limits, and I decided the product questions that changed the result. A team of Claude Code agents did the research, code and checks, working from written briefs: I approved the product spec, the tickets and the working rules; inside those, an orchestrating agent wrote each worker's brief from my instructions and ruled on smaller questions, and one of its rulings was wrong (see [docs/how-i-used-agents.md](docs/how-i-used-agents.md)). Pull requests #1 to #8 each had an independent reviewer agent. From #9 to #38, 17 of 29 went in on tests alone, among them the auth config fix to all 13 guides (#9), the agent brief rules (#10, #11), the writer-prompt fixes (#13), the 360 px layout fix (#14), worker changes (#17, #23, #25) and the daily-cap clamp (#31). From #39 on, every pull request had a reviewer except the 87 drafts (#44) and five docs-only ones: the worker briefs, since removed (#54, #59, #63), the fresh-clone record (#61) and a docs cleanup (#66), the last two merged on my word. In all, 23 of the 71 merged pull requests had no reviewer and 48 had one. The drafts were checked another way. The verifier ran over all 87, and each is labelled "Agent draft, not hand-checked". A separate agent spot-checked 5 of them, 50 checks: 28 supported, 8 partly, 12 not supported and 2 contradicted. The later re-verify of 320 claims (#49) had a reviewer. The agent briefs and tickets are kept out of the repo for length and are available on request.

I recounted from GitHub on 8 December 2026, up to and including #72: 71 merged, 48 with an independent review or fact-check comment before the merge, and 23 merged on tests alone (#9 to #15, #17, #23, #25, #26, #28, #31, #33, #34, #37, #38, #44, #54, #59, #61, #63 and #66). One more, #30, was closed without a merge.

Five calls that changed the result:

1. A guide for deciding: click-by-click pages exist and go stale fastest ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)).
2. Code sets evidence levels from citations, so the agent cannot claim a test ([ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)).
3. Not shipping research rounds 2 and 3. Agents measured both: more cost (up to 0.56 USD a guide) for a gain within noise. They advised against shipping, and I agreed ([t16-round2.md](docs/measurements/t16-round2.md), [t16-round3.md](docs/measurements/t16-round3.md)).
4. Publishing the 87 drafts labelled, with the eval result and both missed checks in view ([ADR 0012](docs/adr/0012-batch-runs-without-the-eval-gate.md)).
5. The reconnect warning: leaving the managed app makes every user reconnect ([composio-auth.md](docs/research/composio-auth.md)), so start the provider's review early ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)).

What reviews caught and missed, and other decisions: [docs/how-i-used-agents.md](docs/how-i-used-agents.md).

## Limits

- 17 of the 90 drafts have under half their claims confirmed; Vercel's 28 cite one page that does not hold them.
- Three guides have "Tested by us" claims, each from one setup attempt on one day: GitHub 12, Gmail 9, Slack 8. Google's consent screen and unverified-app warning were not recorded, and the Slack attempt ran in a developer sandbox, where public distribution is off.
- The number guard checks numbers only.
- Pages that need JavaScript (in practice, a page with under 200 characters of text) or refuse a plain fetch count as unreadable. The verifier marks their claims "could not re-check", a label it also gives when a page loads but the quote is not on it (Xero: 25 of 62 confirmed, 30 could not be re-checked), and the research prompt tells the agent to write such a page down as not found rather than guess what it says. I use no scraping service and do not get around sites that refuse fetches. The next step would be a headless browser for JavaScript pages only.
- Before the bot check, a typed app name that is one letter off a hand-checked guide, an app on the batch list or a Composio toolkit name asks "Did you mean …?" and offers to keep the name as typed (two letters only when both names have 12 or more letters and digits; never for names of 3 or fewer, URLs or exact names). The server asks too: it refuses such a near miss with "Did you mean …?" unless the request says the user chose Keep, so an old tab or a stray direct call cannot start a paid run for it. It guards against accidents only: any caller can send keep. Other names are taken as typed: a misspelling of an app in none of those lists (Patreon is one today, so "Patreoen") or a name typed as a URL still runs, and a direct /new?q= link for such a name starts a run once the bot check passes.
- 20 runs per IP a day, failures included. A failed run still costs money (0.24 to 0.34 USD seen so far), and the page does not show what it cost.
- The GET routes have no rate limit of their own: each /api/status call reads up to about 60 database rows, so a script calling it nonstop could use up the free plan's 5 million rows read a day and stop all database reads until the next day; a Cloudflare rate-limit rule would be the next step.
- Reloading the page during a run that then fails leaves the page waiting for up to 10 minutes before it says the run did not finish, because the guide route answers a failed run the same as a missing guide.
- The per-IP limit counts each IPv6 address on its own, not the /64 network, so one IPv6 network can start more than 20 runs a day. The 10 USD daily cap still bounds spend.
- The verifier's fetch guard checks the host name, not the address it resolves to. It is not reachable today: the live verifier runs on Vercel, fetches over https only and never sends page text back.
- A URL on a country domain of Google, Facebook, Meta, X or Atlassian, such as google.co.uk, is not matched to its guide; the site asks for the app's name.
- Guides are dated snapshots.

## Setup

Tested on Node 24.22.3 only (all three fresh-clone passes); `package.json` sets no minimum. No accounts needed locally. The site and API are one Cloudflare Worker; the agent is a separate Node function, because a Worker on the free plan gets 10 ms of CPU a request and the agent needed up to 305 ms ([ADR 0011](docs/adr/0011-agent-run-on-vercel.md)).

1. `npm ci`. Its warning that esbuild and workerd have install scripts not covered by allowScripts is harmless.
2. Copy `.dev.vars.example` to `.dev.vars`. To browse, use Cloudflare's Turnstile test keys (`TURNSTILE_SITE_KEY=1x00000000000000000000AA`, `TURNSTILE_SECRET=1x0000000000000000000000000000000AA`), any text for `IP_SALT` and `RUN_SECRET`, and `DAILY_SPEND_CAP_USD=10` (empty also means 10). `ANTHROPIC_API_KEY` is needed only to generate a guide. Leave `COMPOSIO_API_KEY` empty: no code reads it.
3. `npx wrangler d1 migrations apply guides_db --local`, then `npm run load:local`.
4. In two terminals, `npm run dev:fn` (the agent) and `npm run dev` (the site). Open the Local address Vite prints, usually http://localhost:5173. If 5173 is busy, Vite picks another port; then set `WORKER_URL` in `.dev.vars` to that address and restart `dev:fn`. Locally you see 100 apps (13 hand-checked, 87 drafts), because the 3 guides from live runs are only in the live database.

Without an Anthropic key you can browse every guide, /report and /method. Only a new guide needs `ANTHROPIC_API_KEY`. `dev:fn` answers 404 to anything but a POST with the `RUN_SECRET` header, so port 8788 in a browser shows "Not found."

Deploy the function prebuilt (`npm run build:fn`, then `npx vercel deploy --prebuilt --prod --yes`) so Vercel never gets `.dev.vars`. Tests: `npm test`, `npm run typecheck`, `bash scripts/secret-scan.sh`, and `npx playwright install chromium` then `npm run e2e`, which tests the live site; `BASE_URL=<the Local address> npm run e2e` tests your local one ([docs/e2e.md](docs/e2e.md)). Cap the eval, which spends real money: `npx tsx --env-file=.dev.vars eval/run.ts --max-usd 4`.

## Where things are

| Path | What it holds |
|---|---|
| README.md | This page |
| GLOSSARY.md | The words the guides use, and what each means |
| docs/spec.md | The product spec I approved |
| docs/problem.md | The developer's problem, in one screen |
| docs/TASK.md | Composio's brief, word for word, with my notes |
| docs/how-i-used-agents.md | How I ran the agents and what reviews caught, in full |
| docs/evidence.md | The evidence rules, the verifier, the hand-check and every eval run |
| docs/demo.md | My demo script, about six minutes |
| docs/redteam.md | 10 unfamiliar apps through the live flow |
| docs/e2e.md | The browser tests and each run's result |
| docs/fresh-clone.md | Three fresh-clone tests, the full-history secret scan and the scan of GitHub text |
| docs/adr/ | 12 decision records |
| docs/measurements/ | Measured runs: the first spike, the evals, the batch, CPU time |
| docs/research/ | Research on the providers and on Composio's auth |
| docs/runbooks/ | The runbook for the setup attempts |
| docs/screenshots/, docs/e2e/, docs/redteam/ | The images the README, the browser tests and the red-team page link to |
| data/ | The 13 hand-checked guides, field notes from the setup attempts, the hand-check logs, the batch list and its drafts, and the data behind /report |
| worker/ | The Cloudflare Worker: the API, Turnstile, the limits and the database queries |
| agent/ | The live agent: research call, writer call, verifier and prompts |
| shared/ | The guide schema, run events and code the Worker, agent and site share |
| web/ | The site's pages |
| fn/ | The Node function that runs the agent |
| eval/ | The eval harness, the judge and every result |
| scripts/ | The batch, the report build, the secret scan and other one-off scripts |
| e2e/ | Playwright tests against the site |
| migrations/ | The database schema |

## Tests and checks

| Check | Result | Source |
|---|---|---|
| Unit tests | 860 passed, 45 files | `npm test` at the head of the quality-bar pull request, after #72; before it, 855 passed in 44 files in a fresh clone at e183631 |
| Typecheck and build | Clean; build passes | `npm run typecheck`, `npm run build` at the head of the quality-bar pull request, and before it in a fresh clone at e183631 |
| Browser suite, deployed site | At e183631 on 8 December 2026: first run **98 passed, 20 skipped, 2 failed** (6.3 min). The 2 failures were one test run at both sizes: spec 1 checks the line under the title and still expected "a real setup attempt on GitHub" from before #67, while the site says "real setup attempts on GitHub, Google and Slack". It failed again when run alone. The page was right and the test out of date, so #72 changes that one expectation (no product code) and the re-run gave **100 passed, 20 skipped, 0 failed** (4.7 min). Specs 12 ("Did you mean") and 13 (runs left today) passed at both sizes in both runs. The 20 skipped include specs 5, 6 and 7, which need `E2E_LIVE=1`, so nothing was spent. The run before, at d747bd0 on 7 December: 86 passed, 20 skipped, 0 failed (5.9 min) | `npm run e2e` against the live site: the first run in a fresh clone at e183631, the re-run in #72's worktree ([docs/e2e.md](docs/e2e.md)) |
| Eval, newest run (run 5, the live agent) | The newest run cleared 7 of the 9 checks of my own bar (78%). The two it missed: key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed. | [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report), [data/report.json](data/report.json) |
| Red-team, 10 apps from outside every list | 8 of 10 got a guide at the first try, 9 after one "Try again" | [docs/redteam.md](docs/redteam.md) |
| Live generation | The spend log for 7 December holds six runs, 1.08 USD in all, and each made a guide. I typed four: Twitch, https://www.coinbase.com (the name came out right from the URL), the typo "Patreoen" and the typo "notionn". Procore came from an independent review. The second "Patreoen" I did not type: an assistant session opened a direct /new?q=Patreoen link in my browser, the bot check passed and the run started. The three typo runs saved guides under the misspelt names (the first Patreoen one held Patreon's content), so I deleted them; their costs (0.16, 0.15 and 0.16 USD) stay in the spend log. "notionn" should have been asked "Did you mean Notion?" three hours after that question shipped, and was not. Nobody could reproduce it (the live site asks in headless Chromium and in real Chrome; a builder tried 11 client paths locally), so it is unexplained. The likely cause, a page still running the script from before the browser question shipped, was never proven. The server now asks too (see Limits). The runs I typed are my real test of live generation. The automated spec (5) does not run by default, because it spends money and may need a person to click the bot check. The orchestrating agent tried spec 5 twice, on 7 December at 11:35 and 19:05 IST; both times it stopped at the bot check and spent nothing | Live /api/guides (Procore, Twitch and Coinbase); the spend log, read by the orchestrating agent on 8 December |
| Per-IP limit | A manual test with one input on 8 December, not the automated spec 7 (which stays skipped by default). The orchestrating agent lowered the limit to 1 run per IP a day, and I typed Harvest on the live home page from an IP that had 6 runs that UTC day (7 December). The page showed "You have used today's new guides. Try again tomorrow, or browse the library." The live database then had no run row and no guide for Harvest, and the day's spend was unchanged at 1.08 USD. The agent then put the limit back to 10; #69 later raised it to 20 | The orchestrating agent's deploy output and database reads; [docs/e2e.md](docs/e2e.md) |
| Fresh clone | Passed at e183631 (8 December 2026): clone to a running site in about 1.3 minutes of commands (1.9 with the unit tests, typecheck and build first). Every README step I ran worked as written (I did not make the `WORKER_URL` change it gives for a busy port 5173, because I started no guide). The earlier passes took 1.5 minutes at 74b3e02 and 2.2 minutes at 5133a56 | [docs/fresh-clone.md](docs/fresh-clone.md) |
| Secret scan | Clean: the working tree, all 307 commits on origin at e183631 (then its only branch; the other branches were deleted on 8 December) and the text of all 71 pull requests | `bash scripts/secret-scan.sh` and `--history` at e183631, plus a wider pattern scan and a scan of GitHub text; method and every match explained in [docs/fresh-clone.md](docs/fresh-clone.md) |

Fresh-clone test and the secret scans, re-run at commit e183631: [docs/fresh-clone.md](docs/fresh-clone.md).
