# Demo, about six minutes

About six minutes: 584 spoken words (about four minutes at 150 words a minute, less with the "skip if short on time" lines cut) plus about 25 clicks. I speak the lines in quote blocks. "Do" lines are what I click. Comments in `<!-- -->` hold the source of each number and are not read aloud. Lines marked "skip if short on time" can go. Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev

## 1. Open (0:00 to 0:30)

Do: start on the home page.

> You're building an agent, and your users want to click "Connect Gmail". Behind that button sits an OAuth app at Google, and nobody tells you whether approval takes an hour or months. Composio's managed app lets you start today. This site tells you what your own app will take.
>
> The library has 103 apps. 13 guides are hand-checked against their sources. The other 90 are agent drafts, labelled as such, each showing how many of its claims the verifier confirmed.

<!-- docs/problem.md, first paragraphs; Hand-checked as defined on /method (web/method/Method.tsx); 13 + 90 as live /api/guides lists on 2026-12-07 (87 from the batch, t17.md, plus Procore, Twitch and Coinbase from live runs; 103 in all); the label: ADR 0012, GLOSSARY.md "Agent draft" -->

## 2. Three guides (0:30 to 2:45)

### GitHub (0:30 to 1:10)

Do: open GitHub from the library. Point at the verdict card: "Self-serve", and the stages "Minutes", "No such stage", "Minutes".

> GitHub is the easy end. Self-serve, no review, no fee. Our own setup attempt took about fourteen minutes to a working test connection. The wait is on your customer's side.

Do: scroll to "Customer-side approval" and click "Quotes" on the first claim.

> Docs say, confirmed. GitHub's own sentence: "When you create a new organization, OAuth app access restrictions are enabled by default." So an owner usually has to approve your app.

<!-- live /api/guides/github: self_serve, cost none; the card's own_account line is the Tested by us claim "Our attempt took about 14 minutes to an active test connection" (data/field-notes/github.json); customer_approval/0 docs, confirmed, quote from docs.github.com -->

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

<!-- live Gmail guide: 14 steps, 1 agent step (open Composio's Your Own Credentials form for Gmail, which shows the redirect URI and the default scopes; Tested by us since the 8 December attempt), 13 STOP lines; web/lib/brief.ts -->

## 4. Live generation (3:15 to 5:00)

> Now name any app that isn't in the library. Before you do: in my last eval this agent got the difficulty right on 12 of 13 apps, every app got a guide, and it stated about a third of the specific facts a hand-checked guide has.
<!-- docs/measurements/t27.md, run 5 (the hybrid agent of PR #42): 13 of 13 guides, difficulty 12 of 13, 23 of 65 key facts stated. PR #42 was merged and deployed on 2026-12-07 at 13:15 IST; the "Before the demo" list checks the deployed function. The 87 drafts are from main's run-3 agent (t16.md: 11 of 13, 27 of 65) -->

Do: type the app into "App name or URL" and press "Get the guide". If the reviewer has none, offer one of these, in this order: YNAB, FreshBooks, Google Classroom, Contentful (all four have a Composio managed app), or Clio Manage (typed as "Clio Manage": Composio has the toolkit with no managed app, so you need your own from the first user).

<!-- Composio status from docs/research/composio-toolkits.json: ynab, freshbooks, google_classroom, contentful managed true; clio_manage managed false; shared/slug.ts turns "Clio Manage" into slug and toolkit clio_manage (own_app_needed), while "Clio" alone gives slug clio with no toolkit and shows "Not in Composio". None is in data/batch/list.json, data/guides, docs/redteam.md, or the apps run live or kept for tests (Procore, Basecamp, Harvest, Twitch, Patreon, Coinbase); none was in live /api/guides on 2026-12-07. None of the five, typed as written here, asks "Did you mean …?": `typo()` in shared/known.ts, which the page and the Worker both use, returns nothing for each, checked with a throwaway script at be69447, not on the live site -->

> It shows Composio's status, then its searches, the pages it reads and each claim it finds.

Skip if short on time.

> The model doesn't pick its levels; code does, from the citations. "Docs say" needs a quote from the provider's own domain, or Composio's docs for claims about Composio. This agent can never write "Tested by us".

> After about forty seconds the guide appears, and the verifier re-reads the cited pages. Chips change from checking to confirmed or downgraded; it never raises a level. At the end a banner gives the time, the cost, about twenty cents, how many claims were confirmed, and a link to share.

<!-- median 40.5 s and 0.199 USD in run 5 (t27.md), 39.4 s and 0.197 USD in run 3 (t16.md); agent/levels.ts; agent/verify.ts. The step list "What the agent did" sits at the bottom, below the guide once it appears -->

If something goes wrong:

- "The sources did not come through. Researching again." (an italic line under "What the agent did"): say "The research came back without citations, so it starts over." Wait.
- "The research found no sources this time. Try again in a minute.": say "The research came back without citations twice, and I'd rather show nothing than an unsourced guide. I'll try once more." Press "Try again" once. If it fails again, type the next app on the list.
- Slow: no guide after 90 seconds, but the step list still grows: say "Most guides land in about forty seconds; this one is reading more pages." Keep talking through the steps. If nothing new appears for a minute, switch to the Google Drive tab and come back later: the run keeps going after you look away, and its guide is saved.
- "The run stopped before it finished. Try again.": say "The connection dropped. I'll try once more." Press "Try again" once.
- A second failure on two apps: say "Here's a draft the same agent wrote in the batch." Open Google Drive (the spot check found its verdict card right).
- The bot check shows a box: click it. "The bot check did not pass. Select Try again to do it again.": press "Try again". "The bot check did not load": reload the page.
- "Someone is generating this guide now. This page opens it as soon as it is ready.": say "Someone else asked for the same app; this page opens it when it's done." Wait.
- "You have used today's new guides. Try again tomorrow, or browse the library.": say "This network used up its 20 runs for today." Open Google Drive.
- On the home page, "New guides are paused: ...", or after submitting, "New guides are paused for today because the daily spending cap is reached.": say "That's the daily spending cap." Open Google Drive.

## 5. The report (5:00 to 5:40)

Do: open /report. Point at the box at the top ("The bar is my own") first, then at "What checking the guides changed" below it.

> First, my eval of the agent, a bar stricter than the brief. The newest run cleared 7 of the 9 checks of my own bar (78%). The two it missed: key facts, 23 of 65 against 46 needed, and stage bands, 31 of 38 against 32 needed. I publish every run, failures included.
>
> Then the checked sample: 625 hand-checks on the 13 guides. 236 confirmed, 378 corrected, 11 could not be verified.

Skip if short on time.

> One run is noisy: the same request on the same nine apps went from 20 facts to 15 between two runs. So one run can't settle a gap that size.

<!-- hand-check log: data/handcheck/ (625 entries: 236 confirmed, 378 corrected, 11 could_not_verify; live /report shows the same since the deploy of #67), shown on /report. Run 5 numbers (23 of 65, need 46) and the 20 to 15 swing: docs/measurements/t27.md; the box at the top of /report ("The bar is my own"; its heading "In short" is visually hidden) gives run 5 (7 of 9 checks, 23 of 65 stated, need 46; data/report.json) -->

## 6. Close (5:40 to 6:00)

> Next time I'd run each agent several times on the same apps before choosing between them, and send a first answer with only a few citations, like LinkedIn's, to the quotes retry. And I'd hand-check the drafts with the lowest verified share first.

<!-- t27.md: "Deciding on a gap this size needs several runs of each agent on the same apps"; "Open finding: a near-uncited first attempt ships"; drafts under half: t17.md -->

## Questions to expect

- How many claims are "Tested by us"? 29, from three real setup attempts: 12 in GitHub, 9 in Gmail, 8 in Slack. The agent did most of the portal work. By our rule it doesn't sign in, handle secrets or click consent, so I did those. GitHub took about 14 minutes to a working test connection. Google and Slack took about 35 minutes each, not counting some of my own time. Two gaps. I clicked through Google's consent screen before the agent read it, so any unverified-app warning wasn't recorded. And Slack ran in a developer sandbox, so it shows what one sandbox did on one day.
  <!-- data/field-notes/{github,gmail,slack}.json; GitHub 19 minutes with the sign-in and cleanup; not counted: gmail-3's untimed owner entries, 21 minutes away or stuck at Slack's sandbox sign-in (slack-4); Composio's default GitHub scopes include repo, shown by GitHub as full control of private repositories -->
- Why publish 87 drafts from an agent that fails your eval? The eval is my own bar, not the brief's. A labelled draft with its verified share tells a reader more than an empty row, and the failed eval stays on /report (ADR 0012).
- Why do some drafts show "0 of 28"? The verifier could not read the page or the claim cites the wrong page; 16 of the 87 batch drafts are under half. The home page puts a note beside such a count: "pages unreadable" or "most claims not backed by their source". Vercel's 28 claims all cite one page that does not hold them.
- What does Hand-checked mean? Agents, directed by me, read each claim against its cited sources, mostly the provider's own docs, and corrected what the sources did not support. Every change is logged in data/handcheck/. It is not Tested by us.
- What did it cost? The batch of 87 drafts cost 16.11 USD, and a new-app run costs about 0.20 USD. The full total is on the Anthropic console, not in the repo.

<!-- ADR 0012; docs/measurements/t17.md (16.111 USD, 16 drafts under half after the re-verify, vercel 0 of 28); t27.md (run 5 median 0.199 USD); /method -->

## Before the demo

- [ ] Generation is open: `curl -s https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/status` shows `"generation":"open"`.
- [ ] Today's spend leaves room for three runs. The cap is 10 USD a day (UTC) and a run reserves 0.60 USD to start, so three runs fit when the sum is 8.20 or less; null means no runs today. Run in Git Bash (not PowerShell), read-only: `npx wrangler d1 execute guides_db --remote --command "SELECT ROUND(SUM(cost_usd), 2) AS usd, COUNT(*) AS runs FROM runs WHERE day = '$(date -u +%F)'"`
- [ ] Rehearse on a different day or network than the demo: each network gets 20 runs per day, failed ones included. The line under the search box says how many are left.
- [ ] A browser profile where the bot check passes: on the home page the bot check shows its tick without a puzzle. Do not submit the form.
- [ ] The live agent is the hybrid of PR #42: the Vercel function was deployed from main at or after the merge of #42 (check its deployment time in the Vercel dashboard).
- [ ] YNAB, FreshBooks, Google Classroom, Contentful and Clio Manage (slug clio_manage) still have no guide (none of them in `curl -s https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/guides`).
- [ ] Never run a demo input before the demo, not even to rehearse. A run stores the guide, and the next visit opens the stored page instead of a live run. Rehearse with an app that is not on the list.
- [ ] Three tabs open: the home page, [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report), and [/g/googledrive](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/googledrive) as the fallback. Plus an empty text editor for the agent brief.

<!-- cap and reserve: wrangler.jsonc, worker/limits.ts, worker/index.ts (spent + reserve > cap pauses); per-IP limit counts runs started (worker/index.ts) -->
