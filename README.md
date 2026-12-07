# OAuth app readiness guides: how I built this

Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev

A developer on Composio who wants their own OAuth app at a provider needs to know how hard that is, how long it takes, what the provider will ask for, and which steps an agent can do for them. This site answers that per provider. It has 13 hand-checked guides: agents I directed researched each provider's own docs, and other agents checked the guides against those sources ([how](#how-far-to-trust-a-guide)). For any other app, a live agent tries to research it and write a guide. In the last eval run a guide took a median of 39.4 s. In that run LinkedIn got no guide, Linear's first attempt failed and its retry passed, and the spend cap stopped the run before Twitter ([t16.md](docs/measurements/t16.md)). Every claim in a guide carries an evidence level, and every claim above Unverified links its source.

What to click first:

1. [/g/gmail](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/gmail), then [/g/github](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/github). Gmail is a heavy review with a paid assessment for restricted scopes; GitHub is self-serve. The verdict card at the top tells them apart.
2. On the home page, type an app that is not in the library into "App name or URL" and press "Get the guide". You see the searches and pages read, then the guide, then the verifier re-checking each claim.
3. [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report). The live agent fails its own eval; [the eval section](#the-eval-the-agent-fails-its-own-gate) says what it gets right and what it misses.

Where it stands:

- The eval fails. The best run passed 7 of 9 checks, and the best key-fact score was 27 of 65 stated against 46 needed ([t16.md](docs/measurements/t16.md)). So the batch of 87 agent-generated guides has not run, and the library is 13 hand-checked guides plus 2 agent-generated ones (Asana and Discord) left over from test runs ([cpu.md](docs/measurements/cpu.md), live site).
- A run for a new app costs about 0.20 USD (median 0.197 USD in run 3). The site stops starting runs at 10 USD a day and then shows generation as paused. The three eval runs cost 9.42 USD together, by their result files ([run 1](eval/results/2026-12-06.json), [run 2](eval/results/2026-12-06-2.json), [run 3](eval/results/2026-12-06-3.json)).
- Run the unit tests with `npm ci && npm test`. [Dev](#dev) has the rest.

## The developer's problem

A developer building an agent wants their users to click "Connect Gmail". Behind that button sits an OAuth app: a registration at the provider with a client ID and secret, a redirect URI, scopes, and the name and logo on the consent screen. Composio has a managed app for 139 of the 687 OAuth toolkits in its managed-auth directory, so for those the developer can start without one ([docs/problem.md](docs/problem.md), [composio-toolkits.json](docs/research/composio-toolkits.json)). Some managed apps carry a caveat: HubSpot's was awaiting approval and Composio's legacy Slack app is unapproved ([spec section 5](docs/spec.md) lists 7). Many developers later need their own app: their own name on the consent screen, scopes the managed app does not request, rate limits they do not share. The other 548 toolkits have no managed app, though 321 of them use dynamic client registration and need no app at all.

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

Every claim has one of four evidence levels: Tested by us, Docs say, Community reports, Unverified ([ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)). Code sets the level from the API's citations ([agent/levels.ts](agent/levels.ts)):

- "Docs say" needs a cited page with a quote on one of the provider's official domains, which the research call names and code filters. For a claim about Composio itself, Composio's docs count too.
- A cited forum, blog or GitHub issue is "Community reports". No citation means "Unverified", and an Unverified claim has no source.
- One research claim with several citations is "Docs say" when any one citation qualifies. A guide claim built from several research claims takes the weakest level among them.
- The live agent cannot write "Tested by us", and every eval run checked that it never did.

The verifier runs after the guide is on screen ([agent/verify.ts](agent/verify.ts)). It reads each cited page: a page the research call already fetched is reused, and up to 10 others are fetched again. Code looks for each quote in the page text. A quote a search result stitched from several passages counts when every passage of 4 words or more is on the page, in page order, and those passages hold at least two thirds of the quote's words; passages under 4 words are not checked at all. The model is shown the page text that matched, never the agent's own wording of the quote (a 90% fuzzy match can carry a "not" the page lacks). Then a model is asked three times whether the passages support the claim. A claim is confirmed only on a majority with no "contradicts" vote; on any other result from two or more valid votes it drops to Unverified, marked downgraded or disputed. A claim past the fetch, request or prompt cap, or with fewer than two valid votes, stays "not checked", unless another of its cited pages did not load or no longer shows the quote, which makes it "could not re-check". A page that did not load, or that no longer shows the quote, leaves the level as it was, marked "could not re-check". A redirect is followed only within the cited site or to one of the guide's official domains. The verifier never raises a level; a test runs every level against every outcome. Each guide shows its verified share as "N of M claims confirmed".

"Hand-checked" on this site means a pass against the sources that I directed; the glossary's definition also allows a setup attempt, and none is done yet. The 13 guides span three difficulty levels on the live site: self-serve (GitHub, Jira, Linear, LinkedIn, Notion, X), review for public use (HubSpot, Shopify, Slack) and heavy review (Gmail, Meta, Xero, Zoom). Agent workers did most of the reading, and other agents checked it:

- Research workers read the providers' own docs ([docs/research/](docs/research/)), and builders turned that into guides.
- An independent worker re-opened the 15 riskiest claims: 6 confirmed, 7 corrected, 2 could not be verified ([claims-recheck-results.md](docs/research/claims-recheck-results.md), [master-rulings.md](docs/research/master-rulings.md)).
- A reviewer checked each guide pull request by re-opening the quotes that changed plus a spot check of others, not every claim. On [PR #6](https://github.com/GagDrag/oauth-app-readiness/pull/6) that was 32 changed quotes and 11 spot checks. The verifier then ran over all 13 guides.
- Every change is logged with its before and after in [data/handcheck/](data/handcheck/): 612 entries, 232 confirmed, 369 corrected, 11 could not verify (counted from [data/report.json](data/report.json), shown on /report).
- On the live site the verifier confirms 463 of 644 sourced claims across the 13 guides. Xero is lowest at 25 of 62. Xero's docs probably render with JavaScript: one fetch of two Xero pages returned only the title, and the research could read Xero pages only sometimes ([t16.md](docs/measurements/t16.md), item 5 of the list for the master; [t16-round2.md](docs/measurements/t16-round2.md)). Nobody measured why the other 37 claims are not confirmed.

"Tested by us" comes only from real setup attempts at GitHub, Slack and Google Cloud: create the OAuth app, create the Composio auth config, make one test connection, time each step, stop before any review submission, then delete everything ([spec section 11](docs/spec.md), [ADR 0005](docs/adr/0005-real-setup-attempts-on-three-portals.md)). No guide has a field note yet, so no claim says "Tested by us" today.

Not done yet: the three setup attempts and their field notes, because they need me logged in at each portal; planned for 7 Dec 2026.

## Decisions that mattered

- A guide for deciding, with the clicking left to the providers. Composio and the providers already publish button-by-button pages, and those go stale fastest. A guide answers how long, how hard, what blocks you, and who does each step. [ADR 0001](docs/adr/0001-decision-guide-not-walkthrough.md)
- The clock stops at the production gate. Time to production ends when users outside your own account can connect. Listing gets its own line, or Slack would look like weeks when unlisted distribution needs no review. [ADR 0002](docs/adr/0002-clock-two-ends-at-production-gate.md)
- Three stages. My first model had two finish lines. Research on the 13 providers showed a capped middle stage at most of them (HubSpot's install cap, Zoom's beta links, Google's test-user cap). The schema also gained traction gates and customer-side approval. [ADR 0010](docs/adr/0010-three-stages-and-schema-additions.md)
- Evidence levels set in code from the citations, so the live agent cannot claim a test it did not run. [ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)
- Two model calls with a claim table between them. The research call (web search and web fetch) writes one fact per line, with the API's citations. The writer call has no tools: it builds the guide from that table and references claim ids, and code maps each reference back to its sources. A number guard checks every number in the written text against the claims it references. A sentence whose number is not there is dropped, or the text falls back to the referenced claim's own text. Sentences without a number are not checked against the claims, and a written claim with no reference stays as written, shown as Unverified. [spec section 6](docs/spec.md), [agent/write.ts](agent/write.ts)
- A verifier that can only downgrade. The guide shows first and the verifier checks it afterwards, so a claim can drop a level while you read. I took that in exchange for a fast first view. [ADR 0004](docs/adr/0004-evidence-levels-and-rules.md)
- An agent brief with STOP lines, so a developer can hand the portal steps to their own agent and keep the steps that need a person. [ADR 0006](docs/adr/0006-agent-brief-per-guide.md)
- The agent runs on Vercel after I measured Worker CPU. See [Where the agent runs](#where-the-agent-runs). The function keeps running after the browser goes away, so a closed tab does not lose the run: the guide is saved, and reopening its page shows it ([fn/handler.ts](fn/handler.ts)).
- Spend guards on a public site with no login ([ADR 0007](docs/adr/0007-spend-limits.md), [spec section 7](docs/spec.md), [worker/limits.ts](worker/limits.ts), [wrangler.jsonc](wrangler.jsonc)):
  - Starting a run needs Turnstile, and at most 10 runs started per IP per day, failed ones included.
  - The day has a cap (10 USD by default). Each run reserves 0.60 USD when it starts and records its real cost when it ends, so parallel runs cannot start past the cap. One run that costs more than its reserve can still take the day slightly over.
  - A hand-checked guide is never re-run. A generated guide younger than 30 days is served from the cache; an older one is re-run on a new request, and its stored page still loads.
- 13 hand-checked guides, and the batch of 87 agent-generated ones only after the agent passes its eval, so I do not publish 87 guides from an agent I have not measured. [ADR 0003](docs/adr/0003-library-13-deep-plus-batch-after-evals.md), [data/batch/list.json](data/batch/list.json)
- Publish the failing eval. /report keeps every real run, FAILs included, and a run the spend cap stopped early stays as a FAIL. [spec section 10](docs/spec.md)

### Where the agent runs

Cloudflare Workers Free allows 10 ms of CPU per request. With the agent inside the Worker, I measured 29 to 305 ms per request. Now the Worker only checks, reserves and pipes the stream, and the agent runs in one free Vercel function: I measured 2 to 4 ms per Worker request over two real runs. See [ADR 0011](docs/adr/0011-agent-run-on-vercel.md) and [docs/measurements/cpu.md](docs/measurements/cpu.md).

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

What the agent gets right: the kind of gate (difficulty 11 of 13 in runs 2 and 3) and its own cost and time (about 0.20 USD and 40 s a guide). It never invents a "Tested" claim, and contradictions stayed at 2 or fewer in runs 2 and 3.

What it misses: specific facts. In run 3 it stated 27 of the 55 facts the judge could judge. I read every fact it did not state in run 2, counted against the first re-judge of that run ([2026-12-06-2-rejudge.json](eval/results/2026-12-06-2-rejudge.json)): 26 of 41 sat on a provider page the research never searched or fetched ([t16-round2.md](docs/measurements/t16-round2.md)). The research is shallow. The eight research calls recorded in round 2 made a median of 1.5 searches and 1 successful fetch each, far below their tool caps ([t16-round2.md](docs/measurements/t16-round2.md)). The second cause is uncited research: in run 3, 7 of 18 research calls came back with no citation at all, counted from the run's console log, which is not in the repo ([t16.md](docs/measurements/t16.md)). That cost LinkedIn its guide.

For a reader, an agent-generated guide gets the difficulty right (11 of 13). Its stage times agreed with the hand-checked guides on 28 of 38 bands in run 3, against a bar of 32, and its cost to reach unlimited use came back unknown on 7 of 11 apps ([t16.md](docs/measurements/t16.md)). It misses about half of the specific facts a hand-checked guide has, such as a provider's install cap, its own stated review time, or a clause in its terms. Read it as a map of what to check before you plan a launch. Each one carries the "Agent-generated" badge, its verified share, and a "Not found" list of what the research looked for and did not find.

### The judge

The first judge (Claude Haiku 5.5) sometimes returned the wrong number of verdicts, so 15 of 65 facts went unjudged in run 2 ([t16.md](docs/measurements/t16.md)). I then measured how often it changed its mind: two judgings of the same saved guides. Haiku with the first prompt flipped 13 of 65 verdicts; with plain verdict definitions, 6; Claude Sonnet 5.5 with the new prompt, 0 ([PR #22](https://github.com/GagDrag/oauth-app-readiness/pull/22), [eval/stability/](eval/stability/)). A stable judge could still be one that never says "contradicted", so I planted two false statements in a saved Slack guide and deleted a third fact. The judge returned contradicted, contradicted and missing, as expected ([eval/calibration/](eval/calibration/), [t16.md](docs/measurements/t16.md)). After a ruling that a compound fact may be stated across up to three sentences, it flipped 1 of 65. The pass bar never moved. Under the final judge, run 2 scored 24 stated, lower than the 27 the broken judge gave it.

### Two research rounds I did not ship

- Round 2 gave the research a list of questions and told it to fetch the provider's own pages. On three apps the stated facts went from 3 to 7 of 15. But 2 of 5 requests came back with no citation, and the retries pushed two apps to 0.47 and 0.49 USD and 66 to 70 s ([t16-round2.md](docs/measurements/t16-round2.md)).
- Round 3 split the research into two parallel calls. On Shopify and Xero, stated facts went from 3 to 4, within run-to-run noise, and the cost per guide was 0.42 and 0.56 USD against a median limit of 0.50 ([t16-round3.md](docs/measurements/t16-round3.md)).

Both rounds raised cost to the limit for a gain I could not tell from noise, and round 2 made uncited research more common. Uncited research is what makes a live run fail in front of a user. So I kept the agent as it was and published the fail.

## How I used agents

I built this with a team of Claude Code agents in Orca. I set the rules: how much money each step may spend, what goes public, the product calls and the quality bar. I decided every question the master agent brought me. Inside those rules the master agent ruled on review findings and did the final test-merge.

- The master session writes no code. It writes specs, answers workers' questions, brings me the questions that need my call, and is the last check before a merge.
- Builders work each on its own branch and worktree, under a written spec and a ticket ([docs/agents/specs/](docs/agents/specs/), 41 specs; [docs/tickets/](docs/tickets/)). Each spec that spends API money sets a cap.
- Every pull request gets an independent reviewer: a fresh agent that did not write the code, told to try to make it lie, to run the tests, to break new rules on purpose and see a test fail, and to make no API calls ([an example spec](docs/agents/specs/ae-review-pr16.md)).
- Research workers found the provider facts, and an independent checker re-opened the riskiest claims.

What reviewers caught before merge:

- A wrong ruling from the master. It had split the auth config step into an agent step that creates the auth config, then a "you" step that pastes the secret. The second check on [PR #6](https://github.com/GagDrag/oauth-app-readiness/pull/6) found that Composio requires the client ID and secret to create an auth config, so the agent step could not come first. [PR #9](https://github.com/GagDrag/oauth-app-readiness/pull/9) fixed it in all 13 guides.
- Holes in the number guard. A loosened guard let "up to 10 of your customers" pass against a source that said "10 business days", "March 31st" against "March 15", and "Q3" against "Q1". The reviewer listed five such holes before merge ([PR #19](https://github.com/GagDrag/oauth-app-readiness/pull/19)).
- A deploy step that would have uploaded secrets. The owner step in the PR body, a plain `npx vercel deploy --prod` from the repo root, would have uploaded `.dev.vars`, with the API key, to Vercel. The step was never run, and the deploy is now prebuilt only ([PR #21](https://github.com/GagDrag/oauth-app-readiness/pull/21)).
- Any github.com page counted as an official source, so a stranger's README on GitHub would have shown as "Docs say". Now only GitHub's docs count, and gists, READMEs, issues and wikis are community ([PR #4](https://github.com/GagDrag/oauth-app-readiness/pull/4)).
- A guide with zero sources would have been saved as a normal guide, after a change removed the uncited-research retry. This was caught on [PR #30](https://github.com/GagDrag/oauth-app-readiness/pull/30), which is still open and fixed it in ea06cf6. It is not what runs today.

What did not work:

- The master's rulings can be wrong, as the auth config case shows. Only the reviewer layer caught it.
- Workers do not always hold a budget. The round 2 worker went 0.27 USD over its revised cap ([t16-round2.md](docs/measurements/t16-round2.md), Money).
- Tests written by agents checked too little at first. The first browser test checked 3 guides and missed 3 others with the same sideways-scroll bug at 360 px ([docs/e2e.md](docs/e2e.md)).
- Agents cannot log in for me, so the setup attempts wait on me in the browser.

## Limits and what I would do next

- The live agent fails its eval, and its guides miss about half the specific facts.
- The number guard checks numbers only. A writer sentence without a number is not checked against the claims it cites; the verifier then checks each claim's text against its quote.
- No "Tested by us" claims yet.
- Xero's docs probably need JavaScript, so the research and the verifier can read them only sometimes.
- Time to guide was measured in Node, not in a browser.
- Guides are a snapshot dated by their "checked" date. Provider rules change.
- Not run: the batch of 87 agent-generated guides. ADR 0003 holds it until the eval passes, and the eval has not passed.
- Not done yet: the red-team round (about 20 unfamiliar apps through the live flow); planned for 7 Dec 2026.
- Next: make citations checkable in code, a short exact quote per claim kept only when code finds it on a page the run read ([PR #30](https://github.com/GagDrag/oauth-app-readiness/pull/30), open). Then a cheaper, deeper research call measured on the same apps, and the batch only if the eval passes.

## Dev

Needs Node 22.12 or later (Wrangler and Vitest require it; tested on Node 24). Running it locally needs no Cloudflare, Vercel or Anthropic account. The site and its API run as one Cloudflare Worker, and the agent run is a separate Node function (ADR 0011).

1. `npm ci`
2. Copy `.dev.vars.example` to `.dev.vars`. To browse, use Cloudflare's public Turnstile test keys, which always pass (`TURNSTILE_SITE_KEY=1x00000000000000000000AA`, `TURNSTILE_SECRET=1x0000000000000000000000000000000AA`), and any text for `IP_SALT` and `RUN_SECRET`. `ANTHROPIC_API_KEY` is needed only to generate a guide; otherwise leave it and `COMPOSIO_API_KEY` empty.
3. `npx wrangler d1 migrations apply guides_db --local` (answer y if it asks), then `npm run load:local`.
4. Start the two servers in two terminals:

```sh
npm run dev:fn   # the agent function, a plain Node server on http://localhost:8788/api/run
npm run dev      # the site and the Worker (Vite with the Cloudflare plugin), which calls RUN_FN_URL
```

Open http://localhost:5173. The library shows the 13 hand-checked guides, then 87 apps marked "Generate on demand". The two agent-generated guides on the live site (Asana, Discord) are not in the local database. `npm run dev:fn` starts without a key and answers 404 to any request without the secret header.

To deploy the function to your own Vercel project, build it first so Vercel gets only `.vercel/output` and never the source or `.dev.vars`:

```sh
npm run build:fn
npx vercel deploy --prebuilt --prod --yes
```

### Tests

```sh
npm test                      # 415 unit tests (Vitest), no API calls
npm run typecheck
bash scripts/secret-scan.sh   # no credentials in tracked files
npx playwright install chromium
npm run e2e                   # browser tests against the live site, at 360 x 640 and 1280 x 720
```

The browser tests are specs 1 to 10 in [e2e/](e2e/): library, guide pages, copy buttons, keyboard, the other pages, then keyboard across the site (8), mobile at 360 px (9) and accessibility (10). They run against the live site and need no local server, key or `.dev.vars`. The last run, from a fresh clone of main: 52 passed, 18 skipped, 0 failed. Specs 5, 6 and 7 need `E2E_LIVE=1` because they start real runs or need a redeploy ([docs/e2e.md](docs/e2e.md)).

The eval spends real API money; give it a cap:

```sh
npx tsx --env-file=.dev.vars eval/run.ts --max-usd 4
npx tsx scripts/build-report.ts   # rebuilds data/report.json from every run in eval/results
```

Not done yet: the final test table (unit, browser, eval); planned for 8 Dec 2026, from the commit that ships.
