# Mini red-team: 10 unfamiliar apps through the live flow

You are a tester for the repo GagDrag/oauth-app-readiness, on a new worktree from main (6ee0d5f or later). The brief for this take-home says: "Be ready for us to submit an unfamiliar app and watch the agent generate its guide live." The owner wants to know how often that works: "a mini red-team of 10 apps that are NOT in the 100 (~3 USD), run the way the evaluator will, to measure the live success rate". Report only: fix no code. Budget: stop at 3.50 USD of API spend in total.

Read first: README.md (Dev section), docs/tickets/T18-red-team.md (the fuller plan; you do the small version below), docs/demo.md (what the owner will say during a live run), docs/e2e.md, e2e/5-live-generation.spec.ts (how a test drives a live run).

## How to run it

The live site's bot check stops an automated browser, and we do not automate around it. So run the same code locally, the way an evaluator would use it: a real browser (Playwright, headed or headless Chromium) types the app name into the home page's box, presses "Get the guide", and watches.
- Local stack: the Worker and site with npm run dev, the agent function with the real model. Your own .dev.vars in this worktree holds Cloudflare's Turnstile TEST keys, made-up IP_SALT and RUN_SECRET, and RUN_FN_URL pointing at your local function. The Anthropic key must come from the main checkout's file without copying or printing it: start the function with two env files, the main checkout's first and yours second so yours wins for everything else, for example: npx tsx --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars --env-file=.dev.vars fn/serve.ts . Never cat, print, log or commit either file.
- Port 8788 is taken by a leftover process from another worker (it has no API key). Use another port for your function (read fn/serve.ts for how) and point RUN_FN_URL at it. Stop your own servers when done.
- The local database: migrations and npm run load:local (100 guides). The per-IP limit is 10 runs a day: if you need more than 10 runs, say so in the report rather than editing limits; a failed first run plus a retry counts twice, so plan the order.
- Never touch the live site, and run no remote command.

## The 10 inputs

Real apps that support OAuth and are NOT in data/batch/list.json or data/guides. Pick them for spread, from docs/research/composio-toolkits.json and your own knowledge: some with a Composio managed app, some where the developer needs their own app, some not in Composio at all, one small or obscure one, one whose docs are heavy on JavaScript, one non-US or non-English one. Type eight as names an evaluator would type and two as the app's website URL. Write the list and why each is in it before you run anything, and do not swap an app out after seeing its result.

## For each run, record

- Outcome: a guide on screen; a guide after the "Researching again" restart; failed with which message; anything that hangs.
- Seconds to the first progress line, to the guide on screen, to the end of the verifier; the cost the page shows.
- The guide: difficulty, the three stage bands, cost to unlimited use, Composio status shown, claims, confirmed share, how many claims are Docs say, Community, Unverified.
- A sanity check of the verdict card by you, in two or three minutes per app from the provider's own docs: right, partly, wrong, or cannot tell, with one line why. Mark clearly that this is your quick reading, not a hand-check.
- Anything on the page that would embarrass a live demo (a wrong app name, an empty section, a broken link, a message that makes no sense, layout breaking on a long name).
If a run fails, press "Try again" once, as the demo script says, and record the second result separately.

## Deliver

docs/redteam.md: the list with reasons, one row per run, then the numbers the owner asked for: success on the first try, success after one "Try again", restarts, failures; median and worst time to guide; median and total cost; and a ranked list of what would hurt a live demo most, each with the smallest fix you can see (do not make it). A pull request with that file only (plus screenshots under docs/redteam/ if they show a problem). Report with worker_done: the headline numbers, total spent, your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
