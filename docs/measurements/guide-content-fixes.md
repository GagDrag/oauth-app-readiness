# Writer changes: time bands, step times and the Composio status (7 Dec 2026)

What changed (pull request "Guide content fixes, part 1"): the writer prompt says when a stage is minutes (a missing time is not a review), what an unknown stage's time text says (a sentence, never the bare word), that a step with no known time has time "", and what each Composio status allows in the Composio box and in steps. Code after the writer (agent/write.ts) turns any bare "unknown" time into "" and drops step sentences that name what the app's Composio status rules out (fitComposio). After the review (last section): a stage time that says nothing beyond the band becomes the band's word "unknown", and fitComposio drops the whole step.

## Method

One research call per app (saved), then the writer three times on the same research: once with the old prompt and code ("before"), twice with the new ones ("after 1", "after 2"). Same input, so the difference is the writer. No verifier on these. Then one full live-path run of Procore with the new code (research, writer, verifier), for cost and time end to end. Real model (claude-sonnet-5-5), local, nothing saved into data/.

Apps: Procore (not in Composio; the reviewer's run), Webex (managed toolkit, not in the library), GitHub (in the library, hand-checked, compared by eye).

## Results

Bands are own_account/limited/unlimited per track. "Unknown/unknown" counts stages whose band is unknown and whose time text is only the word unknown. Composio steps: steps that name Composio, its toolkit page, an auth config or a managed app.

| App | Writer | Bands | Unknown/unknown | Step times | Composio steps | Writer USD | Writer s |
|---|---|---|---|---|---|---|---|
| procore | before | minutes/not_applicable/unknown; minutes/not_applicable/unknown | 2 | minutes, minutes, unknown, unknown, minutes, unknown | 0 | 0.038 | 20.0 |
| procore | after 1 | minutes/not_applicable/unknown; minutes/not_applicable/unknown | 0 | minutes, minutes, '', '', minutes, '' | 0 | 0.037 | 13.4 |
| procore | after 2 | minutes/not_applicable/unknown; minutes/not_applicable/unknown | 0 | minutes, minutes, '', '', minutes, '' | 0 | 0.035 | 13.1 |
| webex | before | minutes/not_applicable/minutes; unknown/unknown/weeks | 2 | 5 minutes, 1 minute, minutes, unknown, 1-3 weeks | 0 | 0.033 | 11.8 |
| webex | after 1 | minutes/not_applicable/minutes; minutes/not_applicable/weeks | 0 | minutes, minutes, minutes, 1-3 weeks | 1 | 0.033 | 11.8 |
| webex | after 2 | minutes/not_applicable/minutes; minutes/not_applicable/weeks | 0 | minutes, minutes, minutes, minutes, minutes, 1-3 weeks | 2 | 0.034 | 11.6 |
| github | before | minutes/not_applicable/minutes | 0 | minutes, minutes, minutes, minutes, unknown | 1 | 0.031 | 11.4 |
| github | after 1 | minutes/not_applicable/minutes | 0 | minutes, minutes, minutes, minutes, '' | 2 | 0.029 | 9.6 |
| github | after 2 | minutes/not_applicable/minutes | 0 | minutes, minutes, minutes, minutes, '' | 2 | 0.030 | 10.3 |

The reviewer's live Procore guide (agent/fixtures/guide-procore-live.json, 7 Dec, old writer): 6 of 6 stage bands unknown with time text "unknown", 7 of 7 step times "unknown", and a step "Use the default redirect URI from the auth fields on Composio's toolkit page" although Procore is not in Composio. The old writer is not stable on the same kind of input: on today's research it gave own_account minutes, so the "before" row above is the better case.

Full live-path run of Procore with the new code: bands minutes/unknown/unknown (one partner-gated track), time texts "No review: creating an app in the Developer Portal provisions a Developer Sandbox.", "No time is given for promoting a version to production.", "No time is given for the Marketplace review."; step times minutes, minutes, "", ""; no step mentions Composio; Composio box: "Procore is not in Composio, so there is no Composio toolkit, managed app or auth config for it." 25 sourced claims, 7 confirmed, 11 could not re-check. 0.169 USD, 39.8 s (the reviewer's run: 0.21 USD, 40 s).

What got better:
- No stage time is the bare word "unknown" any more (4 in the before runs, 0 in 6 after runs). Unknown stages now say which review has no published time.
- Webex's Service App track: own_account went from unknown to minutes (you create the app yourself), as the rule says.
- Step times: 5 steps had the time "unknown" before (over the three apps), none after; a step with no known time now has "" (4 per after run). Every other time is unchanged.
- Procore: no step about Composio in any run, before or after (the before runs happened not to write one); the code check is there for the live case that did.

What did not change or got no worse:
- GitHub matches its hand-checked guide on every band (minutes / no such stage / minutes) and on difficulty (self-serve), before and after. Its steps keep the toolkit-page redirect step and the auth config step, which are right for a managed toolkit.
- Writer cost 0.029 to 0.037 USD a call, before and after; writer time the same or shorter.
- Difficulty: unchanged except Procore's private track (review_for_public_use in all three; partner_gated for the marketplace track in all three).

Not measured: a no_app (DCR) toolkit and an own_app_needed toolkit with the real model. Both are covered by unit tests of the code check (agent/write.test.ts).

## Spend

Research 0.453 USD (3 calls), writer before 0.101 USD plus a first before pass whose output was lost to a script bug (about 0.10 USD, same calls), writer after 0.197 USD (6 calls), full Procore run 0.169 USD. Total about 1.02 USD of the 1.50 USD budget.

## Follow-up after review (7 Dec): own_account wording, verifier on the after-guides

The review of pull request #53 found that the new own_account rule let silence count as "no review": the time text could say "No review: ..." with refs to claims that only say you create the app. The prompt now keeps minutes when the claims show you create the app yourself (and no claim says the provider approves it first), but the time text says only what those claims say ("Opens once you create the app ..."); "No review" is written only when a claim says so; otherwise a stage the claims say nothing about stays unknown. Two full runs with the new prompt, research, writer and verifier each (claude-sonnet-5-5, local, not saved into data/). The sources below are the citations of the time claim's refs.

| App | Track | Stage | Band | Time text | Level | Verify | Sources of the refs |
|---|---|---|---|---|---|---|---|
| TikTok Ads (managed, not in the library; developer profile is reviewed) | Marketing API for advertisers | own_account | unknown | The sources do not say what opens own-account access or how long it takes. | unverified | no_source | none |
| | | limited | unknown | The sources do not say whether outside advertisers are capped before app approval. | unverified | no_source | none |
| | | unlimited | weeks | A third-party guide says the Marketing API app review takes one to two weeks. | community | confirmed | rapidevelopers.com/bolt-ai-integrations/tiktok-ads ("budget one to two weeks for access") |
| Webex | User OAuth integration | own_account | minutes | Opens once you create the integration in the developer portal | docs | confirmed | developer.webex.com/docs/run-an-oauth-integration ("Step 1: Create the Integration") |
| | | limited | unknown | The docs do not say whether outside users need a review. | unverified | no_source | none |
| | | unlimited | unknown | The docs do not say whether outside users need a review. | unverified | no_source | none |
| | App Hub listing | own_account | minutes | Opens once you create the integration in the developer portal | docs | confirmed | same as above |
| | | limited | not_applicable | No limited stage is described. | unverified | no_source | none |
| | | unlimited | weeks | For embedded apps, the review generally takes around 2-3 weeks, depending on how complete the submission is. | docs | confirmed | developer.webex.com/blog/getting-your-embedded-app-approved-for-the-webex-app-hub |

- No stage time says "No review" in either guide, and no own_account is minutes without a source: Webex's minutes has a docs quote, which the verifier confirmed.
- TikTok Ads: the research was not quite silent. A third-party page says the developer profile review takes "within 3 business days", and the writer put it in as a wait step, marked as a third party's word. The own_account band is unknown, not minutes, so the vetted developer account is not hidden.
- Webex user integration: unlimited went from minutes ("No review: the only gate described is the user consent screen", in the first after runs) to unknown. No page the research read says outside users need no review, so the stricter answer is the honest one, and it is less useful. Its not_found says this.
- Verifier: TikTok Ads 11 of 23 confirmed (7 downgraded, 5 could not re-check, 2 pages unreadable); Webex 16 of 24 confirmed (7 downgraded, 1 could not re-check).
- Composio steps: TikTok Ads and Webex are managed, so the toolkit-page redirect step stays, as it should.
- Cost and time: TikTok Ads 0.172 USD, 38.2 s; Webex 0.272 USD, 62.1 s (more fetches than its earlier run). Follow-up spend 0.444 USD, out of the 0.48 USD left. Total for this pull request about 1.47 USD of 1.50.

## Part 2 (7 Dec): one rule for times that say nothing, card sentences, the two pending GitHub claims

What ran, all local with the key from the main checkout, nothing remote:

| Run | What | Result | USD | Seconds |
|---|---|---|---|---|
| `scripts/verify-guide.ts data/guides/github.json --write --pending --all` (new flag `--pending`: only claims at verify "pending" are judged) | gotchas 11 (up to 10 callback URLs) and 12 (remove default scopes) | both confirmed | 0.0007 | 4.9 |
| `scripts/run-guide.ts Withings` (not in Composio, not in the library) | research, writer, verifier on the part 1 and part 2 code | 16 of 20 confirmed; see below | 0.347 | 69.2 |

Total 0.348 USD of the 0.60 USD allowed. A second live run would have passed the limit, so there is one.

Withings, fresh agent output (claude-sonnet-5-5): bands minutes / minutes / unknown; time texts "Opens once you create the application in the developer dashboard; Withings says there are no prerequisites.", "A third-party CLI project says a free app is limited to 10 users until Withings reviews it.", "No time is given for the Withings app review."; step times minutes, minutes, minutes, "" (a wait with no known time); no step names Composio, a toolkit page, an auth config or a managed app. No stage time is a bare "unknown", and no step time either, so the page, the Markdown and the brief print no "unknown" after a band or an actor.

Confirmed share of the hand-checked guides (data/guides, claims with an http(s) source): 459 of 641 before, 461 of 641 after (GitHub 26 of 33 before, 28 of 33 after). `npx tsx scripts/build-report.ts` gives the same data/report.json (621 hand checks; the report holds no verifier counts).

Stored guides, read only: the 100 files in data/guides and data/batch/guides, agent/fixtures/guide-procore-live.json and the live Procore guide (GET /api/guides/procore on the live site, 200). Before: 93 stage times are the bare word "unknown" under an Unknown band, 2 under No such stage (paypal), 191 step times are "unknown" and 2 "not published". With the shared rule (web/lib/labels.ts `stageTime`, `stepTime`) none of them prints a band or an actor followed by "unknown" on the page, in the Markdown or in the brief: a test over every stored file checks it (web/guide/GuideView.test.ts), and it passed once with the live Procore JSON added.

Composio toolkit pages: GET https://docs.composio.dev/toolkits/<toolkit> for the 92 library guides whose status is managed, managed with a caveat or own OAuth app needed: 92 of 92 returned 200. The other 8 are no-app toolkits and get no link. The first review of #53 found /toolkits/procore is 404.

Review round on #58 (no API spend): the reviewer read all 40 card sentences; 5 changed their claim's meaning and 7 more dropped a condition. All 12 were rewritten to keep the condition (gmail Personal mode keeps "only the account that created the app"; jira keeps "if you answer No to the personal-data question"; github keeps "for their personal account"; slack now reads "After 10 active installs: up to 10 business days and up to 10 weeks." (second look: the gate may not be dropped)). `isCut` now also guards "only", "up to", "at least", "under", "over", "if", "unless", "until", "after", "before", and a negation or condition right after a kept word; it still checks word order, not meaning.
