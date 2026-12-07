# Writer changes: time bands, step times and the Composio status (7 Dec 2026)

What changed (pull request "Guide content fixes, part 1"): the writer prompt says when a stage is minutes (a missing time is not a review), what an unknown stage's time text says (a sentence, never the bare word), that a step with no known time has time "", and what each Composio status allows in the Composio box and in steps. Code after the writer (agent/write.ts) turns any bare "unknown" time into "" and drops step sentences that name what the app's Composio status rules out (fitComposio).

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
