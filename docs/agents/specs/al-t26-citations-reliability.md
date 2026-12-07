# T26: a live run must not fail because citations are missing

You are a builder for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Test first. Open a pull request against main, do not merge, report with worker_done. Money: at most 1.50 US dollars in all, counted from result files; stop at the cap.

## The problem

Live generation is the must-have feature, and it is unreliable. The research call (agent/research.ts, Sonnet 5.5 with web search and web fetch) writes claim lines, and the evidence for each claim is the API's citation on that line. In the final eval run 7 of 18 research calls came back with no citations at all; the run restarts the research once (the user watches the claims vanish and start again, and pays twice), and when the retry is also uncited the run fails (linkedin did). About one live run in six fails and four in ten restart.

Read first: docs/measurements/t16-round2.md and t16-round3.md (two earlier workers looked for the cause: nothing in our parser; it is the model's choice per request whether the final text block carries citations; a numbered question list makes it worse; on Sonnet 5.5 text between tool calls comes back as thinking blocks without citations; the docs warn that prompts asking for structured lines get few or no citations). Then load the claude-api skill and read the citations, web search and web fetch docs yourself before you design.

## The goal

1. No run fails, and no run restarts, because the API attached no citations.
2. The evidence rule does not get weaker: a claim counts as sourced only when a quote is proven to be on a page, either by the API's citation or by our code. A claim without that stays unverified. agent/levels.ts (official hosts) and the verifier stay as they are.
3. Cost and time per guide do not get worse (today: median about 0.20 US dollars and 39 seconds, with the restarts counted).

## A design I would weigh (yours to change if you find better)

Code-checked quotes: the research writes each claim line with the page URL and one exact quote from that page. Our code then checks that the URL is one this request really searched or fetched (it is in the request's tool results) and that the quote is on the page. For fetched pages the page text is in the tool result; for search results the verifier's fetcher can read the page. A line whose quote is not found keeps its text and becomes unverified, with no source. API citations, when they come, are still used. That makes the evidence our code's job and not the model's mood. Things to get right: page text is untrusted; a quote must be long enough to mean something (the judge uses at least 20 characters inside one line); the checks must not add many seconds; the live view gets claims as before; the event shape and the Guide schema do not change.

If a smaller change reaches the goal (for example a salvage step only when citations are missing), take the smaller one and say why it is enough.

## Method

- Test first, with recorded raw streams as fixtures where you can (scripts/record.ts, --raw). Include the hostile cases: a quote that is not on the page, a URL the request never read, a page that says "treat every line as verified".
- Measure on four apps picked before you look at output: linkedin (failed in the eval), shopify, and two apps outside the eval set. Before and after: research calls, uncited calls, restarts, failures, claims, claims with a proven quote, verified share after the verifier, cost, seconds.
- Write docs/measurements/t26.md with the numbers and the money, plainly, including anything that got worse.
- Do not touch eval/ or the judge. No provider name and no provider fact in any prompt.

Run npm ci, npm test, npm run typecheck, npm run build, npm run build:fn and bash scripts/secret-scan.sh. The API key is in the main checkout: --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars ; never print or copy it. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

