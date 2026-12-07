# OAuth app readiness guides: how I built this

Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev

A developer on Composio who wants their own OAuth app at a provider needs to know how hard that is, how long it takes, what the provider will ask for, and which steps an agent can do for them. This site answers that per provider. It has 13 hand-checked guides, and a live agent that researches any other app and writes a guide in about 40 seconds (median 39.4 s in the last eval run, [t16.md](docs/measurements/t16.md)). Every statement in a guide carries its evidence level and source.

What to click first:

1. [/g/gmail](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/gmail), then [/g/github](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/github). Gmail is a heavy review with a paid assessment for restricted scopes; GitHub is self-serve. The verdict card at the top tells them apart.
2. On the home page, type an app that is not in the library into "App name or URL" and press "Get the guide". You see the searches and pages read, then the guide, then the verifier re-checking each claim.
3. [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report). The live agent fails its own eval; [the eval section](#the-eval-the-agent-fails-its-own-gate) says what it gets right and what it misses.

## The developer's problem

A developer building an agent wants their users to click "Connect Gmail". Behind that button sits an OAuth app: a registration at the provider with a client ID and secret, a redirect URI, scopes, and the name and logo on the consent screen. Composio owns an approved managed app for 139 toolkits, so the developer can start today without one ([docs/problem.md](docs/problem.md)). Many later need their own: their own name on the consent screen, scopes the managed app does not request, rate limits they do not share. Some toolkits have no managed app, so they need their own app from the first user.

What they cannot see up front ([docs/problem.md](docs/problem.md), [GLOSSARY.md](GLOSSARY.md)):

- Whether getting to production takes an hour or months, and whether it costs money. GitHub takes minutes. Gmail with restricted scopes means Google's verification and a paid security assessment.
- That "my own account works" and "any user can connect" are different finish lines, often with a capped middle stage between them (test users, an install cap, a warning screen).
- Which steps an agent can do in a portal, which need a person or a company (a legal entity, a domain, a privacy policy, a demo video), and which are just waiting on the provider.
- That moving off the managed app makes every connected user reconnect, because tokens belong to a client ID. So the review should start early, while users stay on the managed app.

Composio already links click-by-click setup pages per provider. So a guide skips the clicking and answers time, effort, approval risk, who does each step, and how sure we are ([ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)).

## What a guide gives you

- A verdict card on the first screen, checked at phone size by the browser tests ([docs/e2e.md](docs/e2e.md)): difficulty (Self-serve, Review for public use, Heavy review, Partner-gated), the three stages with a time band each, the cost to reach unlimited use, and what Composio's managed app gives you today and when to move.
- Three stages: your own account, limited outside use, unlimited use. Marketplace listing is a separate line, because it is often optional and counting it makes providers look slower than they are.
- Tracks where scope tiers differ, such as Gmail send-only against Gmail restricted.
- Ordered steps, each marked "Agent can do", "You must do" or "Wait", with a time and a link. Then requirements, customer-side approval (a GitHub organisation or Linear workspace admin can block your app), gotchas, blockers and what to do about them, dated upcoming changes, and what we looked for and could not find.
- Copy agent brief: a prompt built from the steps. An agent does the "agent" steps in order and hits a `STOP:` line at every "you" and "wait" step, where it asks the human and waits ([ADR 0006](docs/adr/0006-agent-brief-per-guide.md)).
- Copy as Markdown, to share the guide with its levels and sources.

## How far to trust a guide

Every claim has one of four evidence levels: Tested by us, Docs say, Community reports, Unverified ([ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)). Code sets the level from the API's citations ([agent/levels.ts](agent/levels.ts)). A claim is "Docs say" only when the API cited a page on the provider's official domain with a quote. A cited forum, blog or GitHub issue is "Community reports". No citation means "Unverified". A claim built on several sources takes the weakest level among them. The live agent cannot write "Tested by us", and every eval run checked that it never did.

The verifier runs after the guide is on screen ([agent/verify.ts](agent/verify.ts)). It re-fetches up to 10 cited pages, finds each quote in the page text in code, and asks a model three times whether the passage supports the claim. A claim is confirmed only on a majority with no "contradicts" vote. Otherwise the claim drops to Unverified and is marked downgraded or disputed. The verifier can keep or lower a level and never raise one; a test runs every level against every outcome. A page it cannot fetch leaves the level as it was, marked "could not re-check". Each guide shows its verified share as "N of M claims confirmed".

The 13 hand-checked guides span three difficulty levels on the live site: self-serve (GitHub, Jira, Linear, LinkedIn, Notion, X), review for public use (HubSpot, Shopify, Slack) and heavy review (Gmail, Meta, Xero, Zoom). "Hand-checked" means a pass against the sources that I directed. Agent workers did most of the reading, and other agents checked it:

- Research workers read the providers' own docs ([docs/research/](docs/research/)), and builders turned that into guides.
- An independent worker re-opened the 15 riskiest claims: 6 confirmed, 7 corrected, 2 could not be verified ([claims-recheck-results.md](docs/research/claims-recheck-results.md), [master-rulings.md](docs/research/master-rulings.md)).
- A reviewer checked each guide pull request against its sources, and the verifier ran over all 13.
- Every change is logged with its before and after in [data/handcheck/](data/handcheck/): 612 entries, 232 confirmed, 369 corrected, 11 could not verify (counted from [data/report.json](data/report.json), shown on /report).
- On the live site the verifier confirms 463 of 644 sourced claims across the 13 guides. Xero is lowest at 25 of 62, because its docs render with JavaScript and the verifier's plain fetch gets only the page title ([t16.md](docs/measurements/t16.md), item 5 of the list for the master).

"Tested by us" comes only from real setup attempts at GitHub, Slack and Google Cloud: create the OAuth app, create the Composio auth config, make one test connection, time each step, stop before any review submission, then delete everything ([spec section 11](docs/spec.md), [ADR 0005](docs/adr/0005-real-setup-attempts-on-three-portals.md)). No guide has a field note yet, so no claim says "Tested by us" today.

OPEN: results of the three setup attempts, their field notes, and which claims they confirmed or corrected.

## Decisions that mattered

- A guide for deciding, with the clicking left to the providers. Composio and the providers already publish button-by-button pages, and those go stale fastest. A guide answers how long, how hard, what blocks you, and who does each step. [ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)
- The clock stops at the production gate. Time to production ends when users outside your own account can connect. Listing gets its own line, or Slack would look like weeks when unlisted distribution needs no review. [ADR 0002](docs/adr/0002-clock-two-ends-at-production-gate.md)
- Three stages. My first model had two finish lines. Research on the 13 providers showed a capped middle stage at most of them (HubSpot's install cap, Zoom's beta links, Google's test-user cap). The schema also gained traction gates and customer-side approval. [ADR 0010](docs/adr/0010-three-stages-and-schema-additions.md)
- Evidence levels set in code from the citations, so the live agent cannot claim a test it did not run. [ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)
- Two model calls with a claim table between them. The research call (web search and web fetch) writes one fact per line, with the API's citations. The writer call has no tools: it builds the guide from that table and references claim ids, and code maps each reference back to its sources. A number guard replaces any sentence whose numbers are not in the claims it cites. So every sentence in a guide traces to a claim. [spec section 6](docs/spec.md), [agent/write.ts](agent/write.ts)
- A verifier that can only downgrade. The guide shows first and the verifier checks it afterwards, so a claim can drop a level while you read. I took that in exchange for a fast first view. [ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)
- An agent brief with STOP lines, so a developer can hand the portal steps to their own agent and keep the steps that need a person. [ADR 0006](docs/adr/0006-agent-brief-per-guide.md)
- The agent runs on Vercel after I measured Worker CPU. See [Where the agent runs](#where-the-agent-runs).
- Spend guards on a public site with no login. A run needs Turnstile, at most 10 new guides per IP per day, and room under a daily cap (10 USD by default). Each run reserves 0.60 USD when it starts and records its real cost when it ends, so parallel runs cannot overshoot the cap. Cached guides always load. [ADR 0007](docs/adr/0007-spend-limits.md), [spec section 7](docs/spec.md), [worker/limits.ts](worker/limits.ts), [wrangler.jsonc](wrangler.jsonc)
- 13 hand-checked guides, and the batch of 87 agent-generated ones only after the agent passes its eval, so I do not publish 87 guides from an agent I have not measured. [ADR 0003](docs/adr/0003-library-13-deep-plus-batch-after-evals.md), [data/batch/list.json](data/batch/list.json)
- Publish the failing eval. /report keeps every real run, FAILs included, and a run the spend cap stopped early stays as a FAIL. [spec section 10](docs/spec.md)

### Where the agent runs

Cloudflare Workers Free allows 10 ms of CPU per request. With the agent inside the Worker, I measured 70 to 305 ms per request. Now the Worker only checks, reserves and pipes the stream, and the agent runs in one free Vercel function: I measured 2 to 4 ms per Worker request over two real runs. See [ADR 0011](docs/adr/0011-agent-run-on-vercel.md) and [docs/measurements/cpu.md](docs/measurements/cpu.md).

## The eval: the agent fails its own gate

The eval runs the live agent on the 13 hand-checked apps and compares each generated guide with the hand-checked one on its first track ([spec section 10](docs/spec.md), [eval/](eval/)). All nine checks must hold on one run. A model judges the key facts: five facts per app that a developer must not miss ([eval/facts/](eval/facts/)), each stated, partial, missing or contradicted. It failed all three runs ([t16.md](docs/measurements/t16.md)):

| Check | Need | Run 1 | Run 2 | Run 3 (final) |
|---|---|---|---|---|
| Runs that finish with a valid guide | 13 of 13 | 13 | 13 | 11 |
| "Tested" levels in generated guides | 0 | 0 | 0 | 0 |
| Difficulty exact | at least 10 of 13 | 9 | 11 | 11 |
| Stage bands agree | at least 32 of 38 | 23 | 30 | 28 |
| Key facts stated | at least 46 of 65 | 27 | 24 | 27 |
| Key facts contradicted | at most 2 | 3 | 0 | 2 |
| Median verified share | at least 70% | 61.4% | 70.8% | 63.2% |
| Median cost per guide | at most 0.50 USD | 0.156 | 0.190 | 0.197 |
| Median time to guide on screen | at most 90 s | 34.2 s | 38.0 s | 39.4 s |

Run 1 used the first judge, which failed on 3 apps. Run 2's key facts are from the re-judge with the final judge ([rejudge-4](eval/results/2026-12-06-2-rejudge-4.json)). The spend cap stopped run 3 before Twitter, and LinkedIn's research came back uncited twice, so it has no guide ([2026-12-06-3.json](eval/results/2026-12-06-3.json)).

What the agent gets right: the kind of gate (difficulty 11 of 13 in runs 2 and 3), cost (about 0.20 USD a guide) and time (about 40 s), and it never invents a "Tested" claim. Contradictions stayed at 2 or fewer in runs 2 and 3.

What it misses: specific facts. In run 3 it stated 27 of the 55 facts the judge could judge. I read every fact it did not state in run 2: 26 of 41 sat on a provider page the research never searched or fetched ([t16-round2.md](docs/measurements/t16-round2.md)). The research is shallow: a median of 1.5 searches and 1 successful fetch per call in the recorded runs, far below its tool caps. The second cause is uncited research: in run 3, 7 of 18 research calls came back with no citation at all, which cost LinkedIn its guide.

For a reader this means an agent-generated guide gets the shape right: self-serve or review, roughly how long, whether it costs money, where you take over. It misses about half of the specific facts a hand-checked guide has, such as a provider's install cap, its own stated review time, or a clause in its terms. Read it as a map of what to check before you plan a launch. Each one carries the "Agent-generated" badge, its verified share, and a "Not found" list of what the research looked for and did not find.

### The judge

The first judge (Claude Haiku 5.5) sometimes returned the wrong number of verdicts, so 15 of 65 facts went unjudged in run 2 ([t16.md](docs/measurements/t16.md)). I then measured how often it changed its mind: two judgings of the same saved guides. Haiku with the first prompt flipped 13 of 65 verdicts; with plain verdict definitions, 6; Claude Sonnet 5.5 with the new prompt, 0 ([PR #22](https://github.com/GagDrag/oauth-app-readiness/pull/22), [eval/stability/](eval/stability/)). A stable judge could still be one that never says "contradicted", so I planted two false statements in a saved Slack guide and deleted a third fact. The judge returned contradicted, contradicted and missing, as expected ([eval/calibration/](eval/calibration/), [t16.md](docs/measurements/t16.md)). After a ruling that a compound fact may be stated across up to three sentences, it flipped 1 of 65. The pass bar never moved. Under the final judge, run 2 scored 24 stated, lower than the 27 the broken judge gave it.

### Two research rounds I did not ship

- Round 2 gave the research a list of questions and told it to fetch the provider's own pages. On three apps the stated facts went from 3 to 7 of 15. But 2 of 5 requests came back with no citation, and the retries pushed two apps to 0.47 and 0.49 USD and 66 to 70 s ([t16-round2.md](docs/measurements/t16-round2.md)).
- Round 3 split the research into two parallel calls. On Shopify and Xero, stated facts went from 3 to 4, within run-to-run noise, and the cost per guide was 0.42 and 0.56 USD against a median limit of 0.50 ([t16-round3.md](docs/measurements/t16-round3.md)).

Both rounds raised cost to the limit for a gain I could not tell from noise, and round 2 made uncited research more common. Uncited research is what makes a live run fail in front of a user. So I kept the agent as it was and published the fail.

## How I used agents

I ran the build as a team of Claude Code agents in Orca. I made the product decisions; the agents researched, wrote code and checked each other.

- One master session that writes no code. It writes specs, answers workers' questions, makes rulings I approve, and is the last check before a merge.
- Builders, each on its own branch and worktree, under a written spec and a ticket ([docs/agents/specs/](docs/agents/specs/), 37 specs; [docs/tickets/](docs/tickets/)). Each spec that spends API money sets a cap.
- An independent reviewer for every pull request: a fresh agent that did not write the code, told to try to make it lie, to run the tests, to break new rules on purpose and see a test fail, and to make no API calls ([an example spec](docs/agents/specs/ae-review-pr16.md)).
- Research workers for the provider facts, and an independent checker for the riskiest claims.

What reviewers caught that would have shipped:

- A wrong ruling from the master. It had split the auth config step into an agent step that creates the auth config, then a "you" step that pastes the secret. The reviewer found that Composio requires the client ID and secret to create an auth config, so the agent step could not come first. Fixed in all 13 guides ([PR #9](https://github.com/GagDrag/oauth-app-readiness/pull/9)).
- Holes in the number guard. A loosened guard let "up to 10 of your customers" pass against a source that said "10 business days", "March 31st" against "March 15", and "Q3" against "Q1". The reviewer listed five such holes before merge ([PR #19](https://github.com/GagDrag/oauth-app-readiness/pull/19)).
- A deploy step that leaked secrets. A plain `npx vercel deploy --prod` from the repo root would have uploaded `.dev.vars`, with the API key, to Vercel. The deploy is now prebuilt only ([PR #21](https://github.com/GagDrag/oauth-app-readiness/pull/21)).
- All of composio.dev counted as official, so a Composio blog post about Slack's review time would have shown as "Docs say" for Slack. Now only Composio's docs count ([PR #4](https://github.com/GagDrag/oauth-app-readiness/pull/4)).
- A guide with zero sources saved as a normal guide, after a change removed the uncited-research retry ([PR #30](https://github.com/GagDrag/oauth-app-readiness/pull/30), open).

What did not work:

- The master's rulings can be wrong, as the auth config case shows. Only the reviewer layer caught it.
- Workers do not always hold a budget. The round 2 worker went 0.27 USD over its revised cap ([t16-round2.md](docs/measurements/t16-round2.md), Money).
- Tests written by agents checked too little at first. The first browser test checked 3 guides and missed 3 others with the same sideways-scroll bug at 360 px ([docs/e2e.md](docs/e2e.md)).
- Agents cannot log in for me, so the setup attempts wait on me in the browser.

## Limits and what I would do next

- The live agent fails its eval, so its guides miss about half the specific facts. ADR 0003 holds the batch of 87 until it passes. OPEN: whether the batch ran, and under what ruling.
- No "Tested by us" claims yet. OPEN: setup attempts.
- OPEN: the red-team round on the live generation flow.
- Xero's docs need JavaScript, so neither the research nor the verifier can read them.
- A closed tab loses a live run ([spec section 7](docs/spec.md)). Time to guide was measured in Node, not in a browser.
- Guides are a snapshot dated by their "checked" date. Provider rules change.
- Next: make citations checkable in code, a short exact quote per claim kept only when code finds it on a page the run read ([PR #30](https://github.com/GagDrag/oauth-app-readiness/pull/30), open). Then a cheaper, deeper research call measured on the same apps, and the batch only if the eval passes.

## Dev

The site and its API run as one Cloudflare Worker. The agent run is a separate Node function (ADR 0011). Locally, copy `.dev.vars.example` to `.dev.vars`, fill it in, and start both in two terminals:

```sh
npm run dev:fn   # the agent function, a plain Node server on http://localhost:8788/api/run
npm run dev      # the site and the Worker (Vite with the Cloudflare plugin), which calls RUN_FN_URL
```

The local database needs its tables and the guides once:

```sh
npm install
npx wrangler d1 migrations apply guides_db --local
npm run load:local
```

Deploy the function prebuilt, so Vercel gets only `.vercel/output` and never the source or `.dev.vars`:

```sh
npm run build:fn
npx vercel deploy --prebuilt --prod --yes
```

- The Vercel project is oauth-app-readiness-agent, already created and linked; deployed with no env vars it is Ready and answers 404 on every path.
- `vercel link` writes a `.env.local` holding a token; `.gitignore` and `.vercelignore` cover it, and it is deleted after each link.

### Tests

```sh
npm test                      # unit tests (Vitest), no API calls
npm run typecheck
bash scripts/secret-scan.sh   # no credentials in tracked files
npx playwright install chromium
npm run e2e                   # browser tests against the live site, at 360 x 640 and 1280 x 720 (docs/e2e.md)
```

The eval spends real API money; give it a cap:

```sh
npx tsx --env-file=.dev.vars eval/run.ts --max-usd 4
npx tsx scripts/build-report.ts   # rebuilds data/report.json from every run in eval/results
```

OPEN: the final test table (unit, browser, eval) at submission.
