# Browser tests on the deployed site (T21)

Playwright specs in `e2e/` that run against the live site, at a phone size (360 x 640) and a desktop size (1280 x 720).

## How to run

```sh
npm install
npx playwright install chromium
npm run e2e                                   # the live site, https://oauth-app-readiness.ojassuniljoshi.workers.dev
BASE_URL=https://<worker>.workers.dev npm run e2e   # any other deployment
npx playwright show-report                    # the HTML report in playwright-report/
```

Specs 5 and 6 are skipped unless `E2E_LIVE=1` is set (see "What specs 5 and 6 still need" below). The tests run one at a time (`workers: 1`) because the copy tests read the clipboard and parallel tests could overwrite it.

| Spec | File | What it checks |
|---|---|---|
| 1 Library | `e2e/1-library.spec.ts` | Every guide `GET /api/guides` lists comes first: the hand-checked guides, then the agent drafts, each part sorted by app name and under its own heading ("Hand-checked guides", "Agent drafts, not hand-checked"), each row with its own badge (Hand-checked or Agent draft, not hand-checked), difficulty and verified share as the API gives them; the 13 hand-checked guides of spec section 9 are all there, and agent drafts may be any number. Then, only if some app on `data/batch/list.json` has no guide, a "Not generated yet" heading and those apps in priority order, as "Generate on demand" with no guide link, difficulty "Not known yet" and no verified share. Once the batch has run there are none, and the page rightly shows no such heading (the test expects exactly the headings that have rows). Each Composio status and each difficulty filter narrows the list to exactly the matching rows, and "Any" brings all rows back |
| 2 Guide page | `e2e/2-guide-page.spec.ts` | Every guide `GET /api/guides` lists, one page load per guide and viewport: the whole verdict card is inside the viewport with the page unscrolled (bounding box), no sideways scroll, the main sections render, level and verify chips use only their labels (so a finished guide never shows "checking"), every Sources link is http(s) and every other guide link is http(s) or `#fn-`, no page errors. One test per viewport; it fails with one list of every guide that failed and why, and saves a screenshot of each. Its time limit grows by 10 s per guide, so about 100 guides get about 17 minutes per viewport. Also: the first agent draft the API lists shows the "Agent draft, not hand-checked" badge, its verified count from the API and both copy buttons Also, on a guide served by a stubbed API (GitHub's, changed): an app not in Composio shows one sentence in place of Today, Move when and Own OAuth app, in the card and the Composio section, and no reconnect line; an Unknown stage shows "Unknown" with no time text under it; the header reads "1 of N claims confirmed, N-1 could not be re-checked". `/g/github` (managed) keeps the reconnect line in both places. At 1280 only: guide prose holds about 75 characters a line (median at most 80, measured in the page's own font; about 100 without the cap) and "On this page" sits to its right |
| 3 Copy buttons | `e2e/3-copy.spec.ts` | Clipboard permission granted, click, read the clipboard. Markdown starts with the app, holds the summary sentence, the checked date and every source URL. The agent brief has one `Rules:` line; its numbered list has one line per step in order, `STOP:` at every "you" and "wait" step and none at "agent" steps; no line outside the list holds step text |
| 4 Keyboard | `e2e/4-keyboard.spec.ts` | On `/g/github`: Tab visits all 121 links, buttons, selects and disclosure summaries in document order, each with a visible focus ring (`:focus-visible` with an outline of at least 2 px), and one more Tab leaves the page (no focus trap). Enter activates Copy as Markdown and Copy agent brief; the keyboard switches the track. Forced-colors mode keeps the focus ring (run once, at 1280) |
| Other pages | `e2e/pages.spec.ts` | Home follows `/api/status`: the paused message only when generation is paused, the bot-check box exactly when the site has a key, no alert, no page error. With Cloudflare's three test site keys (the form is never submitted): a passing check shows no message, a failing one says "The bot check failed, so a new guide cannot start. Reload the page to try again.", one that needs a click says "Complete the bot check below to start a new guide.", and none says "Wait a moment". `/report` matches `data/report.json` of the checkout: every expected value (verdict, note, date, spend, retries, split and dropped votes, each pass check, earlier runs, the agreement and key-facts tables and their totals) comes from the report through the page's own `web/report/summary.ts`, and every number on the page must be a value in the report data or derived from it; a self-check proves a made-up number is caught. The site builds the report into its script and does not serve the file, so run this from the commit that is deployed. `/method` loads. `/g/no-such-app-e2e` shows "There is no guide for that app yet." A one-letter search ("g") gets "Type an app name or a URL." under the box, stays on home and sends nothing to `/api/generate`. Every table on `/report`, with the real report data: no cell clips its text, no sideways page scroll, and at 1280 every table sits inside its container (on a phone a table may scroll, only inside its own region) |
| 8 Keyboard, site | `e2e/8-keyboard-site.spec.ts` | At 1280 x 720 only. Home: Tab from the top reaches the nav links, the search box, both filters and a guide link, every stop has a visible focus ring (the bot check's own frame is left out: it draws its ring inside a page we do not own), and focus leaves the page (no trap); Enter on a guide link opens the guide. Guide page: Enter and Space on Copy as Markdown and on Copy agent brief each copy the right text and announce it in the status region. Never submits the generate form |
| 9 Mobile | `e2e/9-mobile.spec.ts` | At 360 x 640 only, on `/`, `/g/github`, the first agent draft, `/report` and `/method`: no sideways scroll; a table wider than the screen scrolls inside its own focusable region that ends inside the screen; tap targets meet WCAG 2.5.8 (24 x 24 px, or the spacing exception; links inside running text are left out, as the rule does). A second test runs only the tap-target check over every guide in `/api/guides`, because guide text decides how many source links sit side by side. One full-page screenshot per page goes to `test-results/`, not the repo |
| 10 Accessibility | `e2e/10-accessibility.spec.ts` | By hand, because `@axe-core/playwright` is not a dependency, on the same five pages at both sizes: one `main`, the `Main` nav, one h1, no skipped heading level, a name on every input, select, link, button, summary and scroll region, a caption on every table, alt on every image |
| 11 Live view, recorded | `e2e/11-live-view.spec.ts` | The live view on the sample event stream in `shared/fixtures/`, fed through a stubbed fetch, so no run starts and nothing is spent: the progress panel shows before the first event, the phase and counts follow the stream (exactly "3 searches · 3 pages read · 4 claims found" after 14 frames and "4 searches · 6 pages read · 14 claims found" after the guide), a refused run (409, 429, 503, 403, 500) shows its message and no run panel, the finished run shows one result (time, cost, verified share, permalink, Copy link) and no "checking" chip; every non-looping animation is 90 to 250 ms, the progress bar is the only loop, and under prefers-reduced-motion nothing animates Also: a failed read with `url_not_in_prior_context` or `url_not_allowed` reads "(not fetched)" after its URL, with no raw code; a run that ends with "The research found no sources this time." shows Try again with text contrast of at least 4.5:1 against its own background (the red-team saw white on white). Under `page.emulateMedia({ reducedMotion: 'reduce' })` the run panel has no running animation and its bar stands still, filled a third per phase (1/3 while researching, 3/3 while checking the sources) |
| 12 Did you mean | `e2e/12-did-you-mean.spec.ts` | Two tests. First: a typo of a hand-checked guide ("Githb") asks "Did you mean GitHub?" on home and on a direct `/new?q=Githb` visit, before the bot check. Keep and Yes each do what they say, from the keyboard too, with no sideways scroll. Nothing spends: `/api/status` and the bot-check script are stubbed so the check never passes, and every `/api/generate` request is aborted and counted (expected 0). Second (PR #65): a direct POST of "Githb" without keep gets 400 `did_you_mean` from the Worker, before the bot check; when the Worker asks, `/new` shows the same question with no alert and no run panel, and Keep resends with `keep: true`; home sends keep only after Keep. In the second test every page request to `/api/generate` is stubbed or aborted |
| 13 Runs left | `e2e/13-runs-left.spec.ts` | No spend: `/api/status` is stubbed and every `/api/generate` request is answered by the test. Home shows "You can start 20 new guides a day. 17 left today. Library guides are free to open." under the search box, and the library heading does not move when the held status arrives (the line keeps one line of space at 1280 and two under 45rem); with no `runs_left` it drops the number, with neither field, or while generation is paused, it shows nothing. `/new` shows the line without a number while the run is going, and after a stubbed 429 it asks for the status again and shows "0 left today"; after a stubbed 503 `paused` it shows no line. No sideways scroll at 360 or 1280 |
| 5 Live generation | `e2e/5-live-generation.spec.ts` | Skipped (needs `E2E_LIVE=1`) |
| 6 Cap reached | `e2e/6-cap-reached.spec.ts` | Skipped (needs `E2E_LIVE=1` and a redeploy) |

## Result, 2026-12-08, full suite at the final commit (e183631), two runs

First run, then the re-run after one test expectation was fixed.

**First run.** `npm run e2e` from a fresh clone of main at e183631 (the commit deployed to the Worker on 8 December) against the live site: **98 passed, 20 skipped, 2 failed** (6.3 min, 120 tests at the two sizes). Nothing was spent and no run was started: specs 5, 6 and 7 stayed skipped without `E2E_LIVE=1`. Specs 12 and 13 passed at both sizes.

The 2 failures are one test, spec 1's "the line under the title counts the guides GET /api/guides returns, and follows it" (`e2e/1-library.spec.ts:92`), at 360 x 640 and at 1280 x 720. Re-run alone once with `npx playwright test e2e/1-library.spec.ts:92` (23 s): **2 failed** again, the same message. The test expects the line under the title to end "and a real setup attempt on GitHub." (line 98); the site says "and real setup attempts on GitHub, Google and Slack." since #67, and `web/home/index.test.ts` already has the new text. The page is right and the test was out of date.

The 20 skipped are specs 5, 6 and 7 in both projects (6 tests) and one-viewport tests in the other project; this time I did not count the other 14 one by one, because the reporter lists only part of the skipped tests. The run took place while a secret scan of the history ran on the same machine.

**Fix and re-run.** Pull request #72 changes line 98 of `e2e/1-library.spec.ts` (the expected sentence now ends "and real setup attempts on GitHub, Google and Slack.") and a comment beside it. No product code changed; `git grep` found no other spec or unit test that expects the old sentence (`web/home/index.test.ts` has the old wording only as the one-attempt case of `scopeLine`, which still holds). I re-ran `npm run e2e` from this pull request's worktree (main at e183631 with the one-line test change; not a fresh clone, but `npm ci` was run there) against the live site: **100 passed, 20 skipped, 0 failed** (4.7 min, the same 120 tests). Nothing failed and nothing else was touched. Nothing was spent: specs 5, 6 and 7 stayed skipped without `E2E_LIVE=1`.

## Result, 2026-12-08, spec 12 alone (with the server check)

`npx playwright test e2e/12-did-you-mean.spec.ts` from main at be69447 (the same code as a50d0a0: #66 and #67 changed docs and data only) against the deployed site: **4 passed, 0 failed** (16.1 s), each of the two tests at 360 x 640 and at 1280 x 720. The direct POST without keep got the Worker's 400 `did_you_mean`, so nothing was spent. The full suite at the final commit is the section above.

## Manual check, 2026-12-08, per-IP limit (spec 7 by hand)

A manual test with one input, not the automated spec 7, which stays skipped by default. The master lowered the limit (`npx wrangler deploy --var IP_RUNS_PER_DAY:1`). The owner, whose IP had 6 runs that UTC day, typed Harvest on the live home page. `/new?q=Harvest` showed "You have used today's new guides. Try again tomorrow, or browse the library." The live database showed no run row and no guide for Harvest, and the day's spend unchanged at 1.0791 USD. The master put the limit back with `npm run deploy` (its output shows `IP_RUNS_PER_DAY` "10").

## Result, 2026-12-07, spec 12 alone

`npx playwright test e2e/12-did-you-mean.spec.ts` from main at 776c8fe (the same code as 6102258, PR #62; #63 changed docs only) against the deployed site: **2 passed, 0 failed** (10.1 s), one test at 360 x 640 and one at 1280 x 720; the server check and its second test came later. The full suite last ran at 74b3e02, in the fresh-clone test (86 passed, 20 skipped, 0 failed, against the live site and the local one); spec 12 did not exist then.

## Result, 2026-12-07, final UI

`npm run e2e` from origin/main at d747bd0 against the deployed site: **86 passed, 0 failed, 20 skipped** (5.9 min). The earlier full run at main 0a2e22b gave the same counts. Of the 106 tests, 20 skipped: 14 run at one viewport only and skip in the other project (spec 8 x5 on the phone, spec 9 x6 on desktop, and three in specs 2 and 4 on the phone), and specs 5, 6 and 7 in both projects (6 tests), which spend money or need a redeploy and run only with `E2E_LIVE=1`.

## Result, 2026-12-07, fifth run (fresh clone)

`npm run e2e` from a fresh clone of main at 5133a56 (T22, PR #37) against the live site: **52 passed, 0 failed, 18 skipped** (1.8 min). PR #35 added one test, "tap targets on every guide in the library" in spec 9, which runs at 360 x 640 and is skipped at 1280 x 720. Skipped as before: specs 5, 6 and 7 (they need `E2E_LIVE=1`), each one-viewport test in the other project, and the phone run of the forced-colors test.

## Result, 2026-12-07, fourth run (public generation on, keyboard, mobile, accessibility)

`npm run e2e` from main at 2db9aad against the live site: **51 passed, 0 failed, 17 skipped** (1.9 min). Skipped: specs 5, 6 and 7 (they need `E2E_LIVE=1`), each one-viewport test in the other project, and the phone run of the forced-colors test. No page bugs found.

| Spec | 360 x 640 | 1280 x 720 |
|---|---|---|
| 8 Keyboard, home: nav, search box, filters, guide link, rings, no trap | not run | pass |
| 8 Keyboard, guide: Enter and Space on both copy buttons (4 tests) | not run | pass |
| 9 Mobile: `/`, `/g/github`, agent-generated guide, `/report`, `/method` (5 tests) | pass | not run |
| 10 Accessibility: the same five pages (5 tests) | pass | pass |
| Home follows `/api/status` | pass | pass |
| Specs 1 to 4 and the other pages | pass | pass |

Test problems found and fixed on the way (the pages were right):
- The old home test still expected "not switched on yet"; generation is on now, so it follows `/api/status`.
- With the bot check rendered, Tab passes through three `div`s inside `.turnstile` that report no outline: they host Cloudflare's frame, which draws its own ring. They are left out of the ring check, like the frame itself; whether Cloudflare's ring shows is not checked.
- Waiting for network idle never ends on the home page (the bot check keeps a connection open); the mobile spec waits for the page heading instead.
- One run of spec 2 got a blank page for `/g/discord` at 1280 (no nav either: the app itself did not load); the API answered in under 0.6 s and four reruns passed. Spec 2 now retries a blank load once and notes it; two in a row still fail.

Observation, not a failure: the nav links are 21 px tall at 360 px. They pass WCAG 2.5.8 through its spacing exception (no other target within a 24 px circle), so nothing to fix.

## Result, 2026-12-07, third run (15 guides: 13 hand-checked, 2 agent-generated)

`npm run e2e` from main at 97ca611 (PR #24) against the live site: **31 passed, 0 failed, 5 skipped** (2.2 min). The library and `/report` tests were stale after tonight's changes (agent-generated guides in the library, run history and key facts on `/report`) and now follow the API and the report data; the pages themselves were right.

## Result, 2026-12-07, second run, every guide (after PR #14)

`npm run e2e`: **29 passed, 0 failed, 5 skipped** (1.2 min). Spec 2 now runs once per viewport over all 13 guides (about 7 s each); the other specs are unchanged and pass as before.

| Guide | 360 x 640 | 1280 x 720 |
|---|---|---|
| `/g/github` | pass | pass |
| `/g/gmail` | pass | pass |
| `/g/hubspot` | pass | pass |
| `/g/instagram` | pass | pass |
| `/g/jira` | pass | pass |
| `/g/linear` | pass | pass |
| `/g/linkedin` | pass | pass |
| `/g/notion` | pass | pass |
| `/g/shopify` | pass | pass |
| `/g/slack` | pass | pass |
| `/g/twitter` | pass | pass |
| `/g/xero` | pass | pass |
| `/g/zoom` | pass | pass |

The `/report` test passed on the live site (no eval run yet) and, run against a local `vite dev` with a `data/report.json` built from `eval/results/2026-12-06-2.json` (159 eval rows, Fail, 3.10 USD), it passed with the eval run shown too. That report was not committed. With a 360 x 400 viewport the guide spec failed all 13 guides with one line each ("verdict card outside the first screen: ... bottom 588 px of 400"), which shows the failure list works.

## First run, 2026-12-07, against the live site

`npm run e2e`: **29 passed, 2 failed, 5 skipped** (44 s, Chrome for Testing 159).

| Spec | 360 x 640 | 1280 x 720 |
|---|---|---|
| 1 Library: 13 hand-checked guides, not-generated apps | pass | pass |
| 1 Library: Composio status filter | pass | pass |
| 1 Library: difficulty filter | pass | pass |
| 2 Guide page `/g/gmail` | **fail**: sideways scroll (finding 1) | pass |
| 2 Guide page `/g/github` | pass | pass |
| 2 Guide page `/g/slack` | **fail**: sideways scroll (finding 2) | pass |
| 3 Copy buttons, gmail, github, slack | pass (3 of 3) | pass (3 of 3) |
| 4 Tab order, focus ring, no trap | pass | pass |
| 4 Enter on copy buttons and track switch | pass | pass |
| 4 Forced-colors focus ring | not run (once only, at 1280) | pass |
| Home: generation not switched on yet | pass | pass |
| `/report` "No data" | pass | pass |
| `/method` loads | pass | pass |
| Unknown guide | pass | pass |
| 5 Live generation | skipped | skipped |
| 6 Cap reached | skipped | skipped |

In both failing tests the only failed check is the sideways scroll. The verdict card itself fits at 360 x 640 on all three guides.

## Findings

Found on the live site in the first run; both fixed in PR #14. The first spec 2 tested only gmail, github and slack, so it missed jira, xero and zoom, which also scrolled sideways; spec 2 now checks every guide.

1. **`/g/gmail` at 360 x 640 scrolls sideways.** Expected the page to be no wider than the 360 px viewport. Saw a page 431 px wide. Cause: in "Verdict in full", the track line `Heavy review · You pay to reach unlimited use · Scopes: https://mail.google.com/, https://www.googleapis.com/auth/userinfo.email, ...` is a plain `<p>` outside `.claims`, so the long scope URLs never wrap (`overflow-wrap: anywhere` is only set on `.claims` and `.sources`). Screenshot, scrolled right: [finding-gmail-360-overflow.png](e2e/finding-gmail-360-overflow.png). 1280 x 720 is fine.
2. **`/g/slack` at 360 x 640 scrolls sideways.** Expected no sideways scroll. Saw a page 427 px wide. Cause: in "Verdict in full", the row of source links after the summary claim (`docs.composio.dev docs.slack.dev docs.slack.dev docs.slack.dev`) runs to 427 px. That claim sits in a plain `<div>`, not in `.claims`, so its links do not wrap. Screenshot, scrolled right: [finding-slack-360-overflow.png](e2e/finding-slack-360-overflow.png). 1280 x 720 is fine.

Likely fix for both, in `web/guide/guide.css` (for the T01 owner): add `overflow-wrap: anywhere` to `.guide`, or at least to the "Verdict in full" section.

Observations (the specs pass, but worth a look):

- Every hand-checked guide shows "0 of N claims confirmed" (GitHub 0 of 36, Gmail 0 of 63) and every claim chip reads "not checked". That is honest, since no verifier pass has run on the hand-checked guides, but a reader may take it to mean nothing was checked.
- The summary of a hand-checked guide can carry the "Unverified" chip in the verdict card (GitHub, Gmail).
- The first two lines of the agent brief carry the app name and, for a one-track guide, the track name. Both come from the guide but are cut to one line, so they cannot add a rule. No step text appears outside the numbered list.

## Screenshots of the 360 px guide page

Each is the first screen with the page unscrolled: the whole verdict card is visible above the fold.

| `/g/github` | `/g/gmail` | `/g/slack` |
|---|---|---|
| ![GitHub guide at 360 x 640](e2e/github-360.png) | ![Gmail guide at 360 x 640](e2e/gmail-360.png) | ![Slack guide at 360 x 640](e2e/slack-360.png) |

Focus ring on Copy as Markdown at 360 px, and in forced-colors mode at 1280 px:

![Focus ring at 360 px](e2e/focus-copy-markdown-360.png)

![Focus ring in forced-colors mode](e2e/forced-colors-focus-1280.png)

## What specs 5 and 6 still need

Both need the live generation switched on (`TURNSTILE_SECRET`, `TURNSTILE_SITE_KEY`, `RUN_FN_URL` and `RUN_SECRET` set on the Worker, and the agent function deployed with `ANTHROPIC_API_KEY`; ADR 0011), and both run only at 1280 x 720.

**Spec 5, live generation** (about 0.40 USD): `E2E_LIVE=1 npx playwright test e2e/5-live-generation.spec.ts --project desktop-1280`. It uses real Chrome (`channel: 'chrome'`), headed, because Turnstile runs in managed mode. If the bot check asks for a click, a person must click it in the open window; the spec keeps trying to submit for 2 minutes. The default app is Basecamp, which is not on the batch list (all 87 apps on the list have had a guide since the batch). To pick another app, set `E2E_APP` to one with no guide. If the app already has a guide, the spec skips itself and says so. It checks: first progress within 5 s, the verdict card within 90 s (the target from `docs/measurements/t00.md`), at least one "checking" chip when the guide appears, and when the run is done no "checking" chip and at least one final verify state.

**Spec 6, cap reached**, run by the master because it needs two remote deploys:

```sh
npx wrangler deploy --var DAILY_SPEND_CAP_USD:0
E2E_LIVE=1 npx playwright test e2e/6-cap-reached.spec.ts --project desktop-1280
npm run deploy
curl https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/status   # expect "generation":"open"
```

It checks that `/api/status` says paused, the home page shows "New guides are paused ... Guides in the library still load." and `/g/github` still loads. Paste the final `/api/status` here to show the cap is back to 10.

## Live checks before public generation counts as on (specs 5, 7 and 6)

Run by the master, in this order, from one machine and one IP, with `TURNSTILE_SECRET` set on the Worker. Start on a UTC day with no earlier run from this IP, and run every step on that same day: the per-IP count and the cap reset at midnight UTC. Spec 5 costs about 0.40 USD; specs 7 and 6 start no run.

```sh
npm run build && npx wrangler deploy --var IP_RUNS_PER_DAY:1
E2E_LIVE=1 npx playwright test e2e/5-live-generation.spec.ts --project desktop-1280   # uses this IP's one run today
E2E_LIVE=1 npx playwright test e2e/7-ip-limit.spec.ts --project desktop-1280          # the next app is refused with the per-IP message
npx wrangler deploy --var DAILY_SPEND_CAP_USD:0
E2E_LIVE=1 npx playwright test e2e/6-cap-reached.spec.ts --project desktop-1280
npm run deploy
curl https://oauth-app-readiness.ojassuniljoshi.workers.dev/api/status   # expect "generation":"open"
```

**Spec 7, per-IP limit**: asks for Harvest (an app outside the batch list, whose 87 apps all have a guide now; set `E2E_APP2` and its slug `E2E_SLUG2` to pick another app with no guide). It checks that the app has no guide and generation is open, then that `POST /api/generate` answers 429 `ip_limited`, the page shows "You have used today's new guides. Try again tomorrow, or browse the library.", no progress appears, and the app still has no guide. The refusal comes before the reserve, so no run row is written and nothing is spent. Each `wrangler deploy` takes the vars from `wrangler.jsonc` plus its own `--var`, so the cap deploy puts the per-IP limit back to 20, and `npm run deploy` puts both back.