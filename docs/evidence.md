# How far to trust a guide, in full

The README gives the short version. This page has the evidence rules, the verifier, the hand-check and every eval run. Numbers come from the files linked next to them.

## Evidence levels, the verifier and the hand-check

Every claim has one of four evidence levels: Tested by us, Docs say, Community reports, Unverified ([ADR 0004](adr/0004-evidence-levels-and-rules.md)). Code sets the level from the API's citations ([agent/levels.ts](../agent/levels.ts)):

- "Docs say" needs a cited page with a quote on one of the provider's official domains, which the research call names and code filters. For a claim about Composio itself, Composio's docs count too.
- A cited forum, blog or GitHub issue is "Community reports". No citation means "Unverified". A claim the verifier downgrades is also Unverified and keeps its sources.
- One research claim with several citations is "Docs say" when any one citation qualifies. A guide claim built from several research claims takes the weakest level among them.
- The live agent cannot write "Tested by us", and every eval run checked that it never did.

The verifier runs after the guide is on screen ([agent/verify.ts](../agent/verify.ts)). It reads each cited page: a page the research call already fetched is reused, and up to 10 others are fetched again. Code looks for each quote in the page text. A quote a search result stitched from several passages counts when every passage of 4 words or more is on the page, in page order, and those passages hold at least two thirds of the quote's words; passages under 4 words are not checked at all. The model is shown the page text that matched, never the agent's own wording of the quote (a 90% fuzzy match can carry a "not" the page lacks). Then a model is asked three times whether the passages support the claim. A claim is confirmed only on a majority with no "contradicts" vote; on any other result from two or more valid votes it drops to Unverified, marked downgraded or disputed. A claim past the fetch, request or prompt cap, or with fewer than two valid votes, stays "not checked", unless another of its cited pages did not load or no longer shows the quote, which makes it "could not re-check". A page that did not load, or that no longer shows the quote, leaves the level as it was, marked "could not re-check". A redirect is followed only within the cited site or to one of the guide's official domains. The verifier never raises a level; a test runs every level against every outcome. Each guide shows its verified share as "N of M claims confirmed".

"Hand-checked" on this site means a pass against the sources that I directed; the glossary's definition also allows a setup attempt, and three are done: GitHub, Google (Gmail) and Slack. The 13 guides span three difficulty levels on the live site: self-serve (GitHub, Jira, Linear, LinkedIn, Notion, X), review for public use (HubSpot, Shopify, Slack) and heavy review (Gmail, Meta, Xero, Zoom). Agent workers did most of the reading, and other agents checked it:

- Research workers read the providers' own docs ([docs/research/](research/)), and builders turned that into guides.
- An independent worker re-opened the 15 riskiest claims: 6 confirmed, 7 corrected, 2 could not be verified ([claims-recheck-results.md](research/claims-recheck-results.md), [master-rulings.md](research/master-rulings.md)).
- A reviewer checked each guide pull request by re-opening the quotes that changed plus a spot check of others, not every claim. On [PR #6](https://github.com/GagDrag/oauth-app-readiness/pull/6) that was 32 changed quotes and 11 spot checks. The verifier then ran over all 13 guides.
- Every change is logged with its before and after in [data/handcheck/](../data/handcheck/): 625 entries, 236 confirmed, 378 corrected, 11 could not verify (counted from [data/report.json](../data/report.json), shown on /report).
- In the guide files in data/guides/, the verifier confirms 461 of 639 sourced claims across the 13 guides (GitHub 28 of 33). Xero is lowest at 25 of 62. Xero's docs probably render with JavaScript: one fetch of two Xero pages returned only the title, and the research could read Xero pages only sometimes ([t16.md](measurements/t16.md), item 5 of the list for the master; [t16-round2.md](measurements/t16-round2.md)). Nobody measured why the other 37 claims are not confirmed.

"Tested by us" comes only from real setup attempts, at GitHub, Slack and Google Cloud; all three are done. Each one creates the OAuth app, creates the Composio auth config, makes one test connection, times the steps it can, stops before any review submission, then deletes what it made (two things stay on purpose, below) ([spec section 11](spec.md), [ADR 0005](adr/0005-real-setup-attempts-on-three-portals.md)). Each attempt's field notes are in its guide: 12 claims are "Tested by us" in the GitHub guide, 9 in Gmail's and 8 in Slack's.

The GitHub attempt is done ([field notes](../data/field-notes/github.json)): seven steps, about 14 minutes from the Composio form to an active test connection, 19 with the sign-in and cleanup, waits for me left out. The agent registered the OAuth app, saved the auth config, started the test connection and deleted the connection, the auth config and the app. By our rule the agent does not sign in, handle secrets or click consent. So I signed in to Composio, made the client secret, pasted the client ID and secret into Composio's form and clicked Authorize. Afterwards I reported that GitHub had asked for a passkey before making the secret. Composio's default scopes include repo, and GitHub's Authorized OAuth Apps page showed the grant as full control of private repositories.

The Google (Gmail) attempt ran on 8 December ([field notes](../data/field-notes/gmail.json)): eleven steps, about 35 minutes. The agent created a Google Cloud project with no organization, enabled the Gmail API, did its part of the Google Auth Platform setup, added Composio's 11 default scopes plus gmail.send, created the OAuth client, saved the auth config, started the test connection and cleaned up. By our rule it does not sign in, accept terms, type my email or handle secrets. So, in a browser where I was already signed in to Google, I handled the Terms of Service box, picked the support email, typed the contact email, ticked the User Data Policy box, typed my address as the one test user, copied the client ID and secret into Composio's form and went through Google's sign-in and consent screens. The 35 minutes leave out my three untimed entries in the Auth Platform setup (that step's clock ran 14 minutes; 3 are counted), and two of my steps (6 minutes each) are timed from when the agent handed over to when I said done. I approved Google's consent screen before the agent had read it, so any unverified-app warning and any testing-mode text on that screen were not recorded, and no claim about them is "Tested by us"; the 7-day testing limit stays Unverified. What the agent did see: Internal was greyed out, so the app is External and starts in testing mode; the Audience page showed a cap of 100 users before verification; Google lists Composio's default https://mail.google.com/ scope as restricted; and the OAuth client form has a new, unticked box for AI agents.

The Slack attempt ran the same night ([field notes](../data/field-notes/slack.json)): nine steps, about 35 minutes. I signed in and joined Slack's Developer Program. The agent then provisioned a developer sandbox. No card was asked for, though the dashboard said a paid plan or a payment method was needed. Creating the app needed a session in the sandbox: after Slack's sign-in had kept looping back for me, I signed in at the sandbox's own address with a code sent by email. The agent created the app from a pasted manifest with Composio's 47 default scopes as user scopes (the same click installed it in the sandbox), saved the auth config and started the test connection. I copied the client ID and secret and clicked Allow on Slack's consent screen, which the agent read before I clicked. Manage Distribution had no checklist: Slack says public distribution is disabled for apps made in a developer sandbox. The 35 minutes leave out 21 minutes at the sandbox sign-in when I was away or stuck, part of it Slack's sign-in loop, and two of my steps (7 and 3 minutes) are timed from when the agent handed over to when I said done. Because it ran in a sandbox, what it showed (its own sign-in, no card, no distribution checklist) is what one sandbox showed on one day; a normal workspace may differ.

The agent deleted the connected account (Composio reported revoking the token at the provider), the auth config, the OAuth client or the Slack app, and shut down the Google project. I confirmed the end state on screen: no OAuth client and the project pending deletion at Google, no readiness-test app at Slack, no auth config at Composio. Left behind on purpose: the empty Slack sandbox, which archives itself; my Slack Developer Program membership; and the Google project, pending deletion until 7 January 2027 (the deleted OAuth client can be restored for 30 days). Nothing is left at Composio.

## The eval, runs 1 to 3 (6 Dec 2026)

The eval runs the live agent on the 13 hand-checked apps and compares each generated guide with the hand-checked one on its first track ([spec section 10](spec.md), [eval/](../eval/)). All nine checks must hold on one run. A model judges the key facts: five facts per app that a developer must not miss ([eval/facts/](../eval/facts/)), each stated, partial, missing or contradicted. It failed all three runs ([t16.md](measurements/t16.md)):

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

Run 1 used the first judge, which failed on 3 apps. Run 2's key facts are from the re-judge with the final judge ([rejudge-4](../eval/results/2026-12-06-2-rejudge-4.json)). The spend cap stopped run 3 before Twitter, and LinkedIn's research came back uncited twice, so it has no guide ([2026-12-06-3.json](../eval/results/2026-12-06-3.json)).

What the agent gets right: the kind of gate (difficulty 11 of 13 in runs 2 and 3) and its own cost and time (about 0.20 USD and 40 s a guide). It never invents a "Tested" claim, and contradictions stayed at 2 or fewer in runs 2 and 3.

What it misses: specific facts. In run 3 it stated 27 of the 55 facts the judge could judge. An agent read every fact it did not state in run 2, counted against the first re-judge of that run ([2026-12-06-2-rejudge.json](../eval/results/2026-12-06-2-rejudge.json)): 26 of 41 sat on a provider page the research never searched or fetched ([t16-round2.md](measurements/t16-round2.md)). The research is shallow. The eight research calls recorded in round 2 made a median of 1.5 searches and 1 successful fetch each, far below their tool caps ([t16-round2.md](measurements/t16-round2.md)). The second cause is uncited research: in run 3, 7 of 18 research calls came back with no citation at all, counted from the run's console log, which is not in the repo ([t16.md](measurements/t16.md)). That cost LinkedIn its guide.

The 87 drafts were written by this agent, main's as of run 3. For a reader, such a draft gets the difficulty right (11 of 13). Its stage times agreed with the hand-checked guides on 28 of 38 bands in run 3, against a bar of 32, and its cost to reach unlimited use came back unknown on 7 of 11 apps ([t16.md](measurements/t16.md)). It misses about half of the specific facts a hand-checked guide has, such as a provider's install cap, its own stated review time, or a clause in its terms. Read it as a map of what to check before you plan a launch. Each one carries the badge "Agent draft, not hand-checked", its verified share, and a "Not found" list of what the research looked for and did not find.

### The judge

The first judge (Claude Haiku 5.5) sometimes returned the wrong number of verdicts, so 15 of 65 facts went unjudged in run 2 ([t16.md](measurements/t16.md)). An agent then measured how often it changed its mind: two judgings of the same saved guides. Haiku with the first prompt flipped 13 of 65 verdicts; with plain verdict definitions, 6; Claude Sonnet 5.5 with the new prompt, 0 ([PR #22](https://github.com/GagDrag/oauth-app-readiness/pull/22), [eval/stability/](../eval/stability/)). A stable judge could still be one that never says "contradicted", so an agent planted two false statements in a saved Slack guide and deleted a third fact. The judge returned contradicted, contradicted and missing, as expected ([eval/calibration/](../eval/calibration/), [t16.md](measurements/t16.md)). After a ruling that a compound fact may be stated across up to three sentences, it flipped 1 of 65. The pass bar never moved. Under the final judge, run 2 scored 24 stated, lower than the 27 the broken judge gave it.

### Two research rounds not shipped

- Round 2 gave the research a list of questions and told it to fetch the provider's own pages. On three apps the stated facts went from 3 to 7 of 15. But 2 of 5 requests came back with no citation, and the retries pushed two apps to 0.47 and 0.49 USD and 66 to 70 s ([t16-round2.md](measurements/t16-round2.md)).
- Round 3 split the research into two parallel calls. On Shopify and Xero, stated facts went from 3 to 4, within run-to-run noise, and the cost per guide was 0.42 and 0.56 USD against a median limit of 0.50 ([t16-round3.md](measurements/t16-round3.md)).

Both rounds raised cost to the limit for a gain that could not be told from noise, and round 2 made uncited research more common. Uncited research is the main reason live runs fail. The agents that built the rounds recommended against shipping them, and each pull request went back to the original research prompt. I agreed, and published the fail.

## Runs 4 and 5 (7 Dec 2026), and the agent I merged

Run 4 measured PR #30's candidate, which asks for code-checked quotes on every research request. Run 5 measured the hybrid in PR #42: main's research request first, and PR #30's quotes request only when the first answer has five or more claim lines and none cited. Both failed 2 of the 9 checks, stage bands and key facts ([t27.md](measurements/t27.md)):

| Check | Need | Run 3 (main) | Run 4 (PR #30) | Run 5 (hybrid) |
|---|---|---|---|---|
| Runs that finish with a valid guide | 13 of 13 | 11 | 13 | 13 |
| "Tested" levels | 0 | 0 | 0 | 0 |
| Difficulty exact | at least 10 of 13 | 11 | 13 | 12 |
| Stage bands agree | at least 32 of 38 | 28 | 29 | 31 |
| Key facts stated | at least 46 of 65 | 27 | 24 | 23 |
| Key facts contradicted | at most 2 | 2 | 1 | 0 |
| Median verified share | at least 70% | 63.2% | 76.5% | 76.9% |
| Median cost per guide | at most 0.50 USD | 0.197 | 0.201 | 0.199 |
| Median time to guide on screen | at most 90 s | 39.4 s | 38.0 s | 40.5 s |

My merge rule for the hybrid asked for no-guide runs near 0 and at least run 3's 27 key facts. On the same 11 apps it stated 22, so it failed my rule. I merged it anyway. The same unchanged first request on 9 apps fell from 20 to 15 key facts between run 3 and run 5, so the bar of 27 was itself one noisy run; the t27 report could not tell the gap from noise, and I agreed. The hybrid had no run end without a guide (13 eval apps and 4 direct runs), 0 contradictions and 31 of 38 stage bands, against 28. One run of each agent cannot settle a gap of 5 facts; that needs several runs of each on the same apps.

In direct runs of the two apps that failed in the red-team, the hybrid wrote a guide on all 4: Twitch twice and Beeminder twice. Three of the four first answers came back uncited, and the quotes retry proved at least 3 claims each time ([t27.md](measurements/t27.md)).

Known limit, kept on purpose: the retry fires only on a first answer with five or more claim lines and no citation. A first answer with 1 to 4 uncited lines gets no retry either and goes on to the writer with no sources. LinkedIn's first answer in run 5 had one cited line, so its guide has 27 claims and 1 with a source. A threshold such as "under 20% cited" would send it to the retry; that is not measured.
