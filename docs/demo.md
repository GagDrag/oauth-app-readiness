# Five-minute demo

I speak the lines in quote blocks. "Do" lines are what I click. Comments in `<!-- -->` hold the source of each number and are not read aloud. Live site: https://oauth-app-readiness.ojassuniljoshi.workers.dev

## 1. Open (0:00 to 0:20)

Do: start on the home page.

> You're building an agent, and your users want to click "Connect Gmail". Behind that button sits an OAuth app at Google, and nobody tells you whether approval takes an hour or months.
>
> Composio's managed app lets you start today. This site tells you what your own app will take.

<!-- docs/problem.md, first two paragraphs and "The cost is hidden and varies wildly" -->

## 2. Three guides (0:20 to 2:10)

### GitHub (0:20 to 0:55)

Do: open GitHub from the library. Point at the verdict card: Self-serve, and the three stages (minutes, not applicable, minutes).

> GitHub is the easy end. Self-serve, no review, no fee. You fill in one form, paste the client ID and secret into Composio, and your own app works in about five to twenty minutes.
>
> The wait is on your customer's side.

Do: scroll to "Customer-side approval" and open the first claim.

> This claim says "Docs say", and the verifier confirmed it. Here's GitHub's own sentence: "When you create a new organization, OAuth app access restrictions are enabled by default." So in most customer orgs an owner has to approve your app before anyone there can connect.

<!-- live /api/guides/github: track 0 difficulty self_serve, cost none; own_account band minutes "About 5 to 20 minutes"; customer_approval/0 level docs, verify confirmed, quote from docs.github.com about-oauth-app-access-restrictions -->

### Slack (0:55 to 1:30)

Do: open Slack. Point at "Review for public use", the unlimited stage "Months", and the Composio status "Managed app, with a caveat".

> Slack is the middle. Your own app works in your workspace in minutes, and other workspaces can install it the same day. Getting into the Marketplace takes months.

Do: open the Composio box, the "today" claim.

> Here the managed app starts out better. Docs say, confirmed: "Slack has approved Standard and gives it higher rate limits, but it does not receive the four message triggers."
>
> Your own app starts unlisted, and Slack reviews it only after ten active installs. The guide's own line, "your own app can be worse than Standard", shows Unverified: the verifier downgraded it.

<!-- live /api/guides/slack: difficulty review_for_public_use; bands minutes / minutes ("Same day") / months; composio_status managed_caveat; composio/today docs confirmed, quote from docs.composio.dev/toolkits/slack.md; traction_gate/0 docs confirmed ("at least 10 installations on active workspaces"); composio/own_vs_managed unverified, downgraded -->

### Gmail (1:30 to 2:10)

Do: open Gmail. Point at "Heavy review" and "You pay to reach unlimited use". Then switch to the second track.

> Gmail has two tracks. With Composio's default scopes, which are restricted, it's a heavy review. Google estimates six weeks, developers report two to three months, and you need a security assessment every year.
>
> If you only send mail, it's a sensitive scope. About ten business days, and no assessment. The verdict card shows both tracks, so you plan by the scopes you need.

Do: open the first claim under Cost.

> Docs say, confirmed: "Google does not charge the developer any fees for security assessment." You pay the lab. The next line, one lab's price, is only "Community reports", and the verifier couldn't re-check that page.

<!-- live /api/guides/gmail: track 0 heavy_review, cost paid, unlimited band months ("6 weeks for restricted-scope verification ... about 2 to 3 months"); conditions/1 docs confirmed ("at least every 12 months"); track 1 gmail.send review_for_public_use, weeks ("10 business days ... No security assessment is needed"); cost/0 docs confirmed, support.google.com/cloud/answer/13463817; cost/1 community, unreachable -->

## 3. Copy agent brief (2:10 to 2:40)

Do: still on Gmail, press "Copy agent brief" and paste it into the open text editor.

> This turns the guide's steps into a prompt for your own agent. The agent does the portal steps in order, like reading Composio's default scopes. Wherever a step needs you, or a wait on Google, it hits a STOP line: ask the human, then wait until they say it's done. You can hand this to Claude Code or any other agent.

Do: point at two STOP lines.

<!-- web/lib/brief.ts: "STOP: ask the human to do this step, then wait until they say it is done: " and "STOP: ask the human to tell you when this has happened: "; checked by browser spec 3 (docs/e2e.md) -->

## 4. Live generation (2:40 to 4:10)

> Now name any app that isn't in the library. Before you do: in my eval this agent got the difficulty right on 11 of 13 apps, and it missed about half the specific facts. In the last run, 2 of 13 attempts produced no guide. So read what you're about to see as a fast first draft.

<!-- README on main, "The eval" section; docs/measurements/t16.md run 3: difficulty 11 of 13, 27 of 55 judged facts stated, linear attempt 1 and linkedin failed -->

Do: type the app into "App name or URL" and press "Get the guide". If the reviewer has none, offer one of these:

- Salesforce: the largest CRM, with a Composio managed app.
- PayPal: payments, with no managed app, so you need your own from the first user.
- DocuSign: e-signature, also no managed app.

<!-- data/batch/list.json: salesforce rank 5 managed, docusign rank 17 own_app_needed, paypal rank 54 own_app_needed. None is in the library or cached (live /api/guides lists 15 guides: the 13 hand-checked plus asana and discord). Not Pipedrive or Trello: browser specs 5 and 7 need them to have no guide -->

> First you see Composio's status for the app. Then its searches, the pages it reads, and each claim as it finds it.
>
> While it works: the model doesn't pick its evidence levels. Code does, from the citations. "Docs say" needs a quote from a page on the provider's own domain. A blog or forum is "Community reports". No citation, and it's Unverified. This agent can never write "Tested by us".
>
> After about forty seconds the guide appears. Then the verifier re-reads the cited pages, and the chips change from checking to confirmed or downgraded. It can lower a level, never raise one.
>
> The badge says Agent-generated. Under "Not found" it lists what it looked for and didn't find. At the end it shows the cost, about twenty cents, and how many claims were confirmed.

<!-- median 39.4 s to guide and median cost 0.197 USD in run 3 (t16.md); levels by code and never Tested: README on main, "How far to trust a guide" (agent/levels.ts); verifier only lowers: agent/verify.ts -->

If something goes wrong:

- The page says "The sources did not come through. Researching again." Say: "The research came back without citations, so it starts over. That's the failure my eval measured." Wait.
- The page shows "The research found no sources this time. Try again in a minute." or "The run stopped before it finished. Try again." Say: "That's the failure my eval counted: in the last run, 2 of 13 attempts ended here. I'll try once more." Press "Try again" once.
- It fails a second time. Say: "Here's a guide the same agent wrote in an earlier live run." Open Asana from the library (Discord is the second choice).
- The bot check shows a box: click it. If the page says "The bot check did not pass. Select Try again to do it again.", press "Try again". If the bot check does not load, reload the page.
- The page says "New guides are paused for today because the daily spending cap is reached." Say: "That's the spending cap doing its job." Open Asana.

## 5. The report (4:10 to 4:40)

Do: open /report. Point at the key facts row.

> This is the eval, and it fails. I publish it anyway, every run, failures included, because you should know how far to trust an agent-generated guide. The number I watch is key facts: 27 of 65 stated, against 46 needed. The research reads too few pages. I tried two ways to read more. Both cost too much for a gain I couldn't tell from noise, so I didn't ship them.

<!-- README on main, "The eval" and "Two research rounds I did not ship"; data/report.json run 3: key facts 27 of 65, need 46; t16-round2.md, t16-round3.md -->

## 6. Close (4:40 to 5:00)

> Next, I'd make every citation checkable in code: a short exact quote, kept only when code finds it on a page the run read, so a run can't lose its sources. Then deeper research, measured on these same apps. The batch of 87 guides runs only after this eval passes. Thanks.

<!-- README on main, "Limits and what I would do next"; ADR 0003 -->

## Before the demo

- [ ] Generation is open: `curl -s https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/status` shows `"generation":"open"`.
- [ ] Today's spend leaves room for at least three runs. The cap is 10 USD a day (UTC), and a run reserves 0.60 USD to start, so the site pauses above 9.40. Read-only query: `npx wrangler d1 execute guides_db --remote --command "SELECT ROUND(SUM(cost_usd), 2) AS usd, COUNT(*) AS runs FROM runs WHERE day = '$(date -u +%F)'"`
- [ ] A browser profile where the bot check passes: on the home page, the bot check shows its tick without a puzzle. Do not submit the form.
- [ ] Salesforce, DocuSign and PayPal still have no guide (none of them in `curl -s https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/guides`). Do not test-run them: a run caches the guide and spends money.
- [ ] Three tabs open: the home page, [/report](https://oauth-app-readiness.ojassuniljoshi.workers.dev/report), and [/g/asana](https://oauth-app-readiness.ojassuniljoshi.workers.dev/g/asana) as the fallback. Plus an empty text editor for the agent brief.

<!-- cap and reserve: wrangler.jsonc DAILY_SPEND_CAP_USD, worker/limits.ts RESERVE_USD, worker/index.ts pause rule (spent + reserve > cap) -->
