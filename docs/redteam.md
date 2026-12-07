# Mini red-team: 10 unfamiliar apps through the live flow

Run on 7 Dec 2026 from main at 6ee0d5f, on a local stack (Worker and site by `npm run dev`, the agent function by `fn/serve.ts` with the real model), driven by Playwright Chromium the way an evaluator would use the site: type into "App name or URL", press "Get the guide", watch. Turnstile used Cloudflare's test keys. Nothing touched the live site.


## Headline

| Measure | Result |
|---|---|
| Guide on screen at the first try | **8 of 10** |
| Guide after one "Try again" | **9 of 10** (Beeminder needed the retry) |
| Failed after one "Try again" | 1 of 10: Twitch, "The research found no sources this time. Try again in a minute." both times |
| "Researching again" restarts | 3, in 3 of 12 runs (Twitch twice, Beeminder once). **None of the 3 restarts led to a guide**: each run that restarted ended in "no sources" |
| Hangs | 0 |
| First progress line | 1.1 to 1.2 s on every first try; 2.2 to 3.9 s on the three runs after a Worker restart or a "Try again" (Twitch try 2: 2.2 s, Beeminder try 1: 3.9 s, Beeminder try 2: 3.2 s) |
| Time to guide on screen (8 guides with a timing) | median **29.1 s**, worst **36.8 s** (Pinterest). Beeminder took about 47 s from its first submit to its guide, counting the failed first run |
| Time to the end of the verifier (9 guides) | median 34.9 s, worst 49.0 s (Pinterest) |
| Cost per guide (9 guides, as the page shows) | median **0.15 USD**, from 0.05 (Beeminder) to 0.24 (Pinterest) |
| Cost of the 12 runs for the 10 apps | **1.84 USD** (median 0.15 a run). The two failed Twitch runs cost 0.47 USD together and the page shows no cost for them |
| Spent in this session | **1.96 USD**: the 1.84 above plus 0.12 for the 2 unintended runs below |
| Verified share (9 guides) | median 43% (Beeminder, 6 of 14); lowest Webex 1 of 25 and Kroger 2 of 24, highest Etsy 21 of 26 |

## How it was run, and what changed on the way

- Local stack only: the site and Worker by `vite dev` on port 5291 (5173 and 5180 were taken by other workers' servers), the agent function by `npx tsx --env-file=<main checkout>/.dev.vars --env-file=.dev.vars fn/serve.ts` on port 8790 (`FN_PORT`). My own `.dev.vars` held the Turnstile test keys, a made-up `IP_SALT` and `RUN_SECRET`, and `RUN_FN_URL`; the Anthropic key came from the main checkout's file and was never printed. Local D1: migrations, then `npm run load:local` (100 guides).
- A Playwright script (Chromium, headless, 1280 x 720) typed each input into "App name or URL", pressed "Get the guide" until the bot check had its token (as spec 5 does), then sampled the page every 250 ms: first `.live-status` or timeline line, `section.verdict`, the "Done in ..." line or an alert. On an alert with "Try again" it pressed it once. Times are from the press of "Get the guide" (or "Try again") that started that run.
- **Basecamp timings were lost.** The first run finished, but my script crashed on the final full-page screenshot before it wrote its timings. What remains: the run row in the local D1 (started 04:07:42.3, settled 04:08:09.9, so 27.5 s to the end of the verifier, 0.1147 USD) and the saved guide, read later at `/g/basecamp`.
- **2 unintended runs, not part of the 10.** Git Bash rewrote my argument `/g/basecamp` (meant to read the saved page) into `G:/basecamp`, and my script typed that into the box and pressed "Get the guide". The site made the slug `g`, the writer's guide failed validation ("a guide has 1 to 4 tracks"), and the page said **"The guide could not be written this time. Try again in a few minutes."** My script pressed "Try again" once: same message. 0.0695 + 0.0502 = 0.12 USD. They count toward the spend, not toward the success rate.
- **The per-IP limit was passed locally.** With those 2 runs and Twitch's retry, the 10 local runs a day were used up after freee, and Beeminder, Strava and Etsy got "You have used today's new guides. Try again tomorrow, or browse the library." The master first agreed to `IP_RUNS_PER_DAY=20` in my `.dev.vars`, but that has no effect: `worker/limits.ts:41` lets the var only lower the limit (at most 10). With the master's agreement I then changed `IP_SALT` in my local `.dev.vars`, which gives localhost a new IP hash, restarted the local Worker and ran the last three apps. The runs table was kept as it was. Strava's earlier try before the limit showed "The bot check did not pass. Select Try again to do it again." with the test keys, which should always pass; I could not find why, and its retry was refused by the limit. Strava's row below is its run after the new salt.

## The 10 inputs, chosen before any run

None is in `data/batch/list.json` or `data/guides`. Composio status is from `docs/research/composio-toolkits.json`.

| # | Typed as | App | Composio | Why it is in the list |
|---|---|---|---|---|
| 1 | `Basecamp` | Basecamp | managed | A plain managed app, the easy case: does the agent get the common path right? |
| 2 | `Twitch` | Twitch | managed | Managed, with a developer console plus 2FA and a separate verification for some scopes |
| 3 | `Webex` | Webex | managed | Managed; an enterprise app with an integration review for public apps |
| 4 | `Pinterest` | Pinterest | managed | Managed; a well-known app with tiered API access (trial, then standard after review) |
| 5 | `https://vimeo.com` | Vimeo | own app needed | Typed as a URL; the developer needs their own app; API access tiers |
| 6 | `Kroger` | Kroger | own app needed | Docs heavy on JavaScript (developer.kroger.com is a single-page app); a public API plus a partner tier |
| 7 | `freee` | freee | own app needed | Non-US, docs mostly in Japanese; a lower-case brand name an evaluator might type |
| 8 | `Beeminder` | Beeminder | own app needed | Small and obscure; a short API doc with OAuth-style client registration |
| 9 | `Strava` | Strava | not in Composio | Not in Composio at all; a well-known OAuth API with a capped first stage (athlete limit) and a review to lift it |
| 10 | `https://www.etsy.com` | Etsy | not in Composio | Typed as a URL; not in Composio; a personal-access-then-commercial-access review |

## One row per run

Times in seconds from pressing the button. "Guide" is the verdict card on screen; "end" is the "Done in ..." line after the verifier. Cost is what the page shows (the D1 value for runs that failed, which the page does not show). Bands are own account / limited outside use / unlimited use. Levels count the level chips on the finished page (claims in the verdict card and the guide; a claim can show twice), so they need not add up to the "N of M" total.

| # | Input | Try | Outcome | First progress | Guide | End | Cost USD | Difficulty | Bands | Cost to unlimited | Composio shown | Confirmed | Docs say / Community / Unverified chips |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Basecamp | 1 | Guide | lost | lost (under 27.5) | 27.5 (D1) | 0.11 | Self-serve | Minutes / Unknown / Unknown | not found | Managed app, no known caveat | 5 of 15 | 0 / 13 / 6 |
| 2 | Twitch | 1 | Failed after a restart: "The research found no sources this time. Try again in a minute." | 1.1 | - | 36.8 | 0.24 (not shown) | - | - | - | Managed app, no known caveat | - | - |
| 2 | Twitch | 2 (Try again) | Failed after a restart, same message | 2.2 | - | 38.5 | 0.23 (not shown) | - | - | - | same | - | - |
| 3 | Webex | 1 | Guide | 1.2 | 29.0 | 46.8 | 0.15 | Self-serve | Minutes / No such stage / Minutes | no fee | Managed app, no known caveat | 1 of 25 | 16 / 11 / 3 |
| 4 | Pinterest | 1 | Guide | 1.2 | 36.8 | 49.0 | 0.24 | Review for public use | Days / No such stage / Days | no fee | Managed app, no known caveat | 24 of 32 | 22 / 4 / 8 |
| 5 | https://vimeo.com | 1 | Guide | 1.1 | 29.2 | 34.9 | 0.16 | Review for public use | Minutes / Unknown / Days | not found | Own OAuth app needed | 9 of 19 | 10 / 6 / 6 |
| 6 | Kroger | 1 | Guide | 1.1 | 34.0 | 40.0 | 0.15 | Self-serve | Minutes / No such stage / Unknown | not found | Own OAuth app needed | 2 of 24 | 19 / 3 / 6 |
| 7 | freee | 1 | Guide | 1.1 | 31.4 | 40.1 | 0.19 | Review for public use | Minutes / Minutes / Months | not found | Own OAuth app needed | 8 of 29 | 8 / 0 / 24 |
| 8 | Beeminder | 1 | Failed after a restart: "The research found no sources this time. Try again in a minute." | 3.9 | - | 25.1 | 0.09 (not shown) | - | - | - | Own OAuth app needed | - | - |
| 8 | Beeminder | 2 (Try again) | Guide | 3.2 | 19.3 | 24.5 | 0.05 | Self-serve | Minutes / No such stage / Minutes | not found | Own OAuth app needed | 6 of 14 | 7 / 1 / 8 |
| 9 | Strava | 1 | Guide | 1.1 | 21.7 | 28.7 | 0.11 | Review for public use | Minutes / Minutes / Unknown | not found | Not in Composio | 14 of 21 | 17 / 2 / 8 |
| 10 | https://www.etsy.com | 1 | Guide | 1.2 | 24.5 | 32.0 | 0.12 | Review for public use | Minutes / Unknown / Unknown | not found | Not in Composio | 21 of 26 | 17 / 4 / 10 |

Composio status was right on every page that showed it (10 of 10, checked against `docs/research/composio-toolkits.json`). No page scrolled sideways at 360 px or 1280 px, and no browser console error was logged.

## My quick reading of each verdict card

**This is my quick reading, two or three minutes per app from the provider's own docs. It is not a hand-check.**

| App | Reading | Why |
|---|---|---|
| Basecamp | partly | Self-serve is right: Basecamp's own API doc (github.com/basecamp/api, authentication) has you register at launchpad.37signals.com/integrations with no review. But the guide has no "Docs say" claim at all (its sources are third-party pages), and two of three stages say Unknown |
| Twitch | no guide | - |
| Webex | cannot tell | developer.webex.com/docs/integrations came back as a 3 MB page with only its title in text (JavaScript). From memory, Self-serve with optional App Hub listing is right |
| Pinterest | right | access-tiers page: Trial after a review, Standard needs a demo video of the OAuth flow, "allow a few days". Matches the card |
| Vimeo | partly | Upload access for free-plan developers is reviewed by hand, up to five business days, as the card says; paid plans are approved automatically. "Review for public use" overstates it: the review is only for upload access |
| Kroger | cannot tell | developer.kroger.com renders with JavaScript; my fetch of its quick start came back empty |
| freee | right | developer.freee.co.jp application types: private apps up to 5 offices, public apps 20 by default, a review to lift that. Matches; the 1 to 2 month review time I did not check |
| Beeminder | right | api.beeminder.com: register at beeminder.com/apps/new, no review step |
| Strava | partly | Getting started: single-player mode, then the dashboard upgrade to 10 athletes (the card's limited stage is right but does not say 10), then a review form to go past 10. The card shows that last stage as Unknown |
| Etsy | partly | Seller Apps approved in minutes and Commercial Access reviewed by hand with no set time: right. But the summary says outside users need a Personal App; Etsy's docs say new Personal Apps are no longer available |

## What would hurt a live demo most, ranked

1. **A well-known managed app gets no guide.** Twitch failed twice in a row with "The research found no sources this time. Try again in a minute.", each run after a "Researching again" restart, about 37 s and 0.24 USD each, with nothing on screen but the failure. All 3 restarts in this test ended in failure, so the restart did not save a single run. Each failed run made 2 research requests, but on a restart the page drops the first request's lines, so only the retries are on record: in all 3 retry requests (the first requests' lines were not kept) every claim line ends in an index marker the model typed as text instead of using the API's built-in citations, which is why code sees no citation. Two forms occur: `|23-5,23-11` (Twitch line 14: "...no review step.|23-5,23-11") and `|7-4:5`. freee, which got its guide, shows a third form, `|<cite index="11-4">`. Smallest fix: not a one-line change. The retry re-sends the same request with no memory of the first answer, and editing `agent/prompts/research.ts` conflicts with pull request #42, which pins the first request. Pull request #42 changes exactly this retry: it becomes a quotes request (`C|section|fact|url|exact quote`) whose quotes code checks against pages the run read. It would probably have turned these 3 restarts into guides (the Composio toolkit page was read without error in all 3 runs, and one proven quote is enough), but that is not proven without a run. Its one risk: if the model types index markers on the retry as it did here, the line has no URL field, the claim is recorded as having no quote, and the run fails the same way. Screenshot: [docs/redteam/twitch-no-sources.png](redteam/twitch-no-sources.png).
   - In that screenshot, and in Beeminder's first failed try, "Try again" shows as an empty box. I did not watch it live: I saw it only in my script's full-page screenshots, taken by headless Chromium at 1280 x 720, on the failed state after "The research found no sources this time" (Twitch try 2 and Beeminder try 1). The button is there with its label: the cause is white text on a white background, because `web/home/home.css:8` gives `.live-actions button` `color: var(--bg)` on a dark background and `web/live/live.css:5` then sets the background to `var(--bg)` without resetting the colour. This matches what pull request #43 describes ("a failed run's 'Try again' button had white text on white (invisible)"), so it looks like the same bug; I did not run #43's branch to confirm.
2. **Raw citation markers on screen.** The same typed markers show at the end of "Found" lines in "What the agent did" (12 to 23 lines each in Twitch, freee and Beeminder's first try), and freee's verdict card shows `|<cite index="11-4">` under "Move when" (the card clamps it to "|<cite…"). freee's guide got through with 24 of its 32 level chips Unverified. Smallest fix: on the C lines in `agent/parse.ts`, strip a trailing marker field in all three forms: the comma form (`|23-5,23-11`), the colon form (`|7-4:5`) and the cite-tag form (`|<cite index="a-b,c-d">`). That is safe there, since a trailing field holding only an index is never a fact. It hides the markers; it does not cite the claims. Screenshot: [docs/redteam/freee-cite-tag.png](redteam/freee-cite-tag.png).
3. **"1 of 25 claims confirmed" on docs that render with JavaScript.** Webex (1 of 25, 25 "could not re-check") and Kroger (2 of 24, 19 "could not re-check"): the verifier could not read the provider's pages, the same cause the README gives for Xero. It reads as a bad guide on stage. Smallest fix: in `docs/demo.md`, keep the three named apps and add one line saying what "could not re-check" means; on the page, word the count as "N of M confirmed, K could not be re-read" wherever it shows: the live view (`web/live/Live.tsx`, lines 150 and 189) and the guide page header (`web/guide/GuideView.tsx:152`).
4. **The per-IP limit.** An evaluator who tries more than 10 apps in a day from one address, failed runs and each "Try again" included, gets "You have used today's new guides. Try again tomorrow, or browse the library." This test needed 14 runs: 12 for the 10 apps plus the 2 mistakes. Also, `IP_RUNS_PER_DAY` can only lower the limit (`worker/limits.ts:41`), so a tester cannot raise it locally. Smallest fix: none in code; say it in `docs/demo.md` and the README Dev section.
5. **Failed runs cost the most and show no cost.** Twitch's two failures cost 0.47 USD, more than any guide, and the page shows no cost on a failure. Smallest fix: none needed for the demo; the README could say a failed run costs up to 0.24 USD.
6. **Empty-looking stage cards.** 5 of 9 guides show a stage as "Unknown" with "unknown" under it (Basecamp, Vimeo, Kroger, Strava, Etsy). Smallest fix: in `web/guide/GuideView.tsx` near line 182, skip the time text when the band is unknown. Screenshot: [docs/redteam/basecamp-unknown-unknown.png](redteam/basecamp-unknown-unknown.png).
7. **The Composio block when there is no managed app.** Strava's reads "Today: Not found. Move when: Not found. Own OAuth app: Not found.", and every guide, including the 6 with no managed app (Vimeo, Kroger, freee, Beeminder, Strava, Etsy), shows "Moving to your own OAuth app makes every connected user reconnect." That sentence does not apply when there is nothing to move from; Vimeo's and Kroger's own text says "no reconnect from switching" right above it. Smallest fix: show the reconnect line (`RECONNECT`) only for managed and managed-with-caveat apps, in both places it appears: the verdict card (`web/guide/GuideView.tsx:201`) and the full Composio section (`web/guide/GuideView.tsx:261`). Screenshot: [docs/redteam/strava-not-in-composio.png](redteam/strava-not-in-composio.png).
8. **App name from a URL.** "https://www.etsy.com" became the heading "etsy" in lower case; "https://vimeo.com" became "Vimeo". Smallest fix: capitalise the first letter of a name taken from a host. Screenshot: [docs/redteam/etsy-lowercase-name.png](redteam/etsy-lowercase-name.png).
9. **Nonsense input.** "G:/basecamp" became the slug `g` and "The guide could not be written this time. Try again in a few minutes." The message is plain, but "try again" will not help and the retry spends again (0.12 USD for both). Smallest fix: refuse a query whose slug is shorter than 2 characters with the 400 message "Type an app name or its URL, up to 100 characters."
10. **Jargon in the timeline.** Failed reads show raw codes in bold: "Could not read: https://dev.twitch.tv/docs/authentication/register-app/ (url_not_in_prior_context)" in 4 runs (Twitch both tries, Strava, Etsy), where the model fetched a URL before it had searched for it, and "(url_not_allowed)" in Kroger's run. Smallest fix: in `web/live/Live.tsx`, label both codes in plain words, for example "(not fetched)".
11. **Broken or blocked source links.** 6 of the 64 source links on the 9 guides did not return 2xx or 3xx to a plain GET: npm.io (500, Basecamp), community.cisco.com (403, Webex), developer.k1.ciscospark.com and dev-preview.webex.com (no answer, Webex), a GitHub repository (404, Kroger), old.beeminder.com/api (no answer, Beeminder). I did not open them in a browser.
12. **A bot-check failure with the test keys.** Once (Strava, before the IP limit) the page said "The bot check did not pass. Select Try again to do it again." The cause is unknown and it did not happen again.

Timing is not a risk: first progress came within 1.1 to 1.2 s on every first try (2.2 to 3.9 s after a Worker restart or a "Try again"), and every guide was on screen within 37 s, against the 90 s target.
