# T21: End-to-end browser tests on the deployed site

**Lane:** none. **Depends on:** T15, T17 (run again in T23). **Branch:** `t21-e2e-deployed`.

## Goal

Repeatable browser tests against the live workers.dev URL that prove the whole product works for a real visitor, including a phone-sized screen and a keyboard-only pass on the guide page.

## Read first

docs/spec.md sections 7, 8, 12, 15; docs/tickets/T01-guide-page.md (the verdict rule); `docs/measurements/t00.md`.

## May touch

`e2e/`, `playwright.config.ts`, `package.json` (one dev dependency and an `e2e` script), `docs/e2e.md`.

## Work

Tool: **Playwright** (`@playwright/test`). It is the smallest tool that gives repeatable results here: one dev dependency, runs against any base URL, and has viewport emulation, keyboard-only navigation, clipboard reading and an HTML report built in. Driving a browser by hand (Orca browser, computer use) cannot be rerun the same way.

`BASE_URL=https://<worker>.workers.dev npm run e2e` runs these specs:
1. Library: the index lists the hand-checked and agent guides; each filter narrows the list.
2. Guide page (`/g/gmail` and `/g/github`): at 360 × 640 and 1280 × 720 the whole verdict card is inside the viewport before any scroll (assert its bounding box); sections and level chips render; source links are http(s).
3. Copy as Markdown and Copy agent brief: grant clipboard permission, click, read the clipboard, check the verdict and a "STOP:" line.
4. Keyboard only on the guide page: Tab reaches every button and link in order with a visible focus ring, Enter activates the copy buttons and the track switch; no focus trap.
5. Live generation of one app outside the library (about 0.40 USD): first progress within 5 s, the guide appears within the latency target, at least one claim goes from "checking" to a final verify state.
6. Cap reached: redeploy with `wrangler deploy --var DAILY_SPEND_CAP_USD:0`, check the paused message on the home page and that a cached guide still loads, then redeploy normally and check `/api/status` is open again.

Turnstile runs in managed mode on the live site. Run with a real Chrome channel, headed. If a challenge needs a click, the spec pauses for a human and `docs/e2e.md` says so; never add a bypass to the Worker.

## Done when (evidence)

`npm run e2e` passes against the live URL; the HTML report summary and screenshots of the 360 px guide page pasted into `docs/e2e.md`; the cap is back to 10 (paste `/api/status`).

## Skills to load

modern-web-guidance:modern-web-guidance (accessibility checks), run. Context7 for Playwright.

## Must not

Add a Turnstile bypass or test-only route to production. Leave the cap at 0. Spend over 2 USD. Run the specs against localhost and call it done.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t21-e2e-deployed` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
