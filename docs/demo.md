# Demo, about six minutes

About six minutes: roughly three and a half minutes of speech plus about 25 clicks. I speak the lines in quote blocks. "Do" lines are what I click. Comments in `<!-- -->` hold the source of each number and are not read aloud. Lines marked "skip if short on time" can go. Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev

## 1. Open (0:00 to 0:30)

Do: start on the home page.

> You're building an agent, and your users want to click "Connect Gmail". Behind that button sits an OAuth app at Google, and nobody tells you whether approval takes an hour or months. Composio's managed app lets you start today. This site tells you what your own app will take.
>
> The 13 guides in the library are hand-checked: agents I directed read each claim against its sources and corrected what the sources didn't support.

<!-- docs/problem.md, first paragraphs; Hand-checked as defined on /method (web/method/Method.tsx) -->

## 2. Three guides (0:30 to 2:45)

### GitHub (0:30 to 1:10)

Do: open GitHub from the library. Point at the verdict card: "Self-serve", and the stages "Minutes", "No such stage", "Minutes".

> GitHub is the easy end. Self-serve, no review, no fee. Your own app works in about five to twenty minutes. The wait is on your customer's side.

Do: scroll to "Customer-side approval" and click "Quotes" on the first claim.

> Docs say, confirmed. GitHub's own sentence: "When you create a new organization, OAuth app access restrictions are enabled by default." So an owner usually has to approve your app.

<!-- live /api/guides/github: self_serve, cost none, own_account "About 5 to 20 minutes"; customer_approval/0 docs, confirmed, quote from docs.github.com -->

### Slack (1:10 to 1:55)

Do: open Slack. Point at "Review for public use", the unlimited stage "Months", and "Managed app, with a caveat".

> Slack is the middle. Your own app works in your workspace in minutes, other workspaces can install it the same day, and the Marketplace takes months.

Do: scroll to the "Composio" section and click "Quotes" on the "Today" claim.

> Here the managed app starts out better. Docs say, from Composio's own docs: "Slack has approved Standard and gives it higher rate limits, but it does not receive the four message triggers."

Skip if short on time. Do: point at "Own OAuth app or managed app:" and its chips.

> The line saying your own app can be worse shows Unverified. The verifier downgraded it.

<!-- live /api/guides/slack: review_for_public_use; bands minutes / minutes ("Same day") / months; managed_caveat; composio/today docs, confirmed, cites docs.composio.dev only (Composio's docs count for claims about Composio, agent/levels.ts); composio/own_vs_managed unverified, downgraded -->

### Gmail (1:55 to 2:45)

Do: open "Gmail (Google)". Point at "Heavy review" and "You pay to reach unlimited use". Pick the second option in the "Track" dropdown, then the first again.

> Gmail has two tracks. With Composio's default scopes, which are restricted, it's a heavy review and you pay for a security assessment. If you only send mail, it's about ten business days, with no assessment.

Do: under "Verdict in full", unlimited use, click "Quote" on "Restricted scopes must be reverified".

> Docs say, confirmed: apps "must be reverified for compliance and complete a security assessment at least every 12 months."
<!-- live /api/guides/gmail: track 0 heavy_review, paid; track 1 review_for_public_use, unlimited time docs confirmed ("10 Business days", "No security assessment is needed"); track 0 unlimited conditions/1 docs confirmed. The track 0 review time is Unverified (downgraded), so it is not said aloud -->

## 3. Copy agent brief (2:45 to 3:15)

Do: press "Copy agent brief" and paste it into the open text editor. Point at the first step, then the STOP lines.

> This turns the steps into a prompt for your own agent. Here the agent reads Composio's default scopes. Every portal step is a STOP, because a person has to be signed in: ask the human, then wait until they say it's done.

<!-- live Gmail guide: 14 steps, 1 agent step (read the default redirect URI and scopes on Composio's toolkit page), 13 STOP lines; web/lib/brief.ts -->

## 4. Live generation (3:15 to 5:00)

> Now name any app that isn't in the library. Before you do: in my eval this agent got the difficulty right on 11 of 13 apps and missed about half the specific facts. In the last run one app, LinkedIn, got no guide, one run failed and passed on its retry, and the spend cap stopped the run before Twitter.
<!-- README on main, "The eval"; docs/measurements/t16.md run 3: "LinkedIn ended with no guide and Twitter never ran", Linear used the run's one retry; 27 of 55 judged facts stated -->

Do: type the app into "App name or URL" and press "Get the guide". If the reviewer has none, offer Salesforce (a CRM with a Composio managed app), PayPal or DocuSign (both with no managed app, so you need your own from the first user).

<!-- data/batch/list.json: salesforce managed, paypal and docusign own_app_needed; none in live /api/guides. Not Pipedrive or Trello: browser specs 5 and 7 need them to have no guide -->

> It shows Composio's status, then its searches, the pages it reads and each claim it finds.

Skip if short on time.

> The model doesn't pick its levels; code does, from the citations. "Docs say" needs a quote from the provider's own domain, or Composio's docs for claims about Composio. This agent can never write "Tested by us".

> After about forty seconds the guide appears, and the verifier re-reads the cited pages. Chips change from checking to confirmed or downgraded; it never raises a level. At the end: the cost, about twenty cents, and how many claims were confirmed.

<!-- median 39.4 s and 0.197 USD in run 3 (t16.md); agent/levels.ts; agent/verify.ts. The step list "What the agent did" sits at the bottom, below the guide once it appears -->

If something goes wrong:

- "The sources did not come through. Researching again." (an italic line under "What the agent did"): say "The research came back without citations, so it starts over." Wait.
- "The research found no sources this time. Try again in a minute.": say "That's the failure my eval measured: LinkedIn's research came back uncited twice. I'll try once more." Press "Try again" once.
- "The run stopped before it finished. Try again.": say "The connection dropped. I'll try once more." Press "Try again" once.
- A second failure: say "Here's a guide the same agent wrote in an earlier live run." Open Asana (Discord is the second choice).
- The bot check shows a box: click it. "The bot check did not pass. Select Try again to do it again.": press "Try again". "The bot check did not load": reload the page.
- "Someone is generating this guide now. This page opens it as soon as it is ready.": say "Someone else asked for the same app; this page opens it when it's done." Wait.
- "You have used today's new guides. Try again tomorrow, or browse the library.": say "This network used up its ten runs for today in rehearsal." Open Asana.
- On the home page, "New guides are paused: ...", or after submitting, "New guides are paused for today because the daily spending cap is reached.": say "That's the daily spending cap." Open Asana.

## 5. The report (5:00 to 5:40)

Do: open /report. Point at the "Pass criteria" row "Key facts stated".

> This is the eval, and it fails. I publish every run, failures included, so you know how far to trust an agent-generated guide. Key facts: 27 of 65 stated, against 46 needed. 10 were never judged, because LinkedIn had no guide and Twitter never ran.

Skip if short on time.

> The research reads too few pages. Round 2 found more facts but lost its citations more often. Round 3 cost about fifty cents a guide for no clear gain. I shipped neither.

<!-- /report Pass criteria: "27 of 65 stated; 14 partial, 12 missing, 2 contradicted, 10 not judged", need 46 (data/report.json); t16-round2.md: 3 to 7 of 15, 2 of 5 requests uncited; t16-round3.md: 0.42 and 0.56 USD, 3 to 4 stated -->

## 6. Close (5:40 to 6:00)

> Next, I'd make every citation checkable in code: a short exact quote, kept only when code finds it on a page the run read, so a lost citation is caught in code. I'd measure that on these same apps. The batch of 87 guides runs only after this eval passes.

<!-- README on main, "Limits and what I would do next"; PR #30 is open; ADR 0003 -->

## Questions to expect

- Why is "Tested by us" 0? Only my own setup attempts can produce it, and none is done yet; they are planned for 7 Dec 2026.
- Why does the eval fail, and why publish it? The research reads too few pages, so it states 27 of 65 key facts against 46 needed. A reader of an agent-generated guide should know that.
- Why 15 guides, not 100? The batch of 87 waits for a passing eval. 13 are hand-checked, and Asana and Discord came from earlier live runs.
- What does Hand-checked mean? Agents, directed by me, read each claim against its cited sources, mostly the provider's own docs, and corrected what the sources did not support. Every change is logged in data/handcheck/. It is not Tested by us.
- What did it cost? The three eval runs cost 9.42 USD by their result files, and a new-app run costs about 0.20 USD. The full total is on the Anthropic console, not in the repo.

<!-- README on main ("Not done yet", "Where it stands"); /method; ADR 0003; eval/results/2026-12-06.json, -2.json, -3.json -->

## Before the demo

- [ ] Generation is open: `curl -s https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/status` shows `"generation":"open"`.
- [ ] Today's spend leaves room for three runs. The cap is 10 USD a day (UTC) and a run reserves 0.60 USD to start, so three runs fit when the sum is 8.20 or less; null means no runs today. Run in Git Bash (not PowerShell), read-only: `npx wrangler d1 execute guides_db --remote --command "SELECT ROUND(SUM(cost_usd), 2) AS usd, COUNT(*) AS runs FROM runs WHERE day = '$(date -u +%F)'"`
- [ ] Rehearse on a different day or network than the demo: each network gets 10 runs per day, failed ones included.
- [ ] A browser profile where the bot check passes: on the home page the bot check shows its tick without a puzzle. Do not submit the form.
- [ ] Salesforce, PayPal and DocuSign still have no guide (none of them in `curl -s https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/guides`). Do not test-run them: a run caches the guide and spends money.
- [ ] Three tabs open: the home page, [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report), and [/g/asana](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/asana) as the fallback. Plus an empty text editor for the agent brief.

<!-- cap and reserve: wrangler.jsonc, worker/limits.ts, worker/index.ts (spent + reserve > cap pauses); per-IP limit counts runs started (worker/index.ts) -->
