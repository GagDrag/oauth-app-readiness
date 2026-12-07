# README final pass 1: screenshots, numbers, test table

You are a writer and fact-checker for the repo GagDrag/oauth-app-readiness (a take-home for Composio: OAuth app readiness guides; live at https://oauth-app-readiness.ojassuniljoshi.workers.dev). Work in this new worktree on a new branch from main (34898b3 or later), open ONE pull request, then worker_done. No API spend, no remote commands, generate nothing on the live site. This machine is short of memory: one server, one browser at a time.

The site is in its final shape (pull requests #43, #53, #55, #56, #57 and #58 are merged and deployed). Bring README.md, docs/evidence.md, docs/demo.md and docs/how-i-used-agents.md up to date with it. Change only what is stale or marked TO FILL; do not rewrite sections that are right.

## 1. Screenshots (README.md "TO FILL: screenshots")
Take them from the LIVE site with Playwright (the repo's own e2e setup; chromium is installed): the home page at 1280 (title, scope line, search box, the first rows with a row note visible); the GitHub guide's summary card at 1280 and at 390 (it carries Tested by us claims); the top of /report at 1280 (the "In short" summary and "What checking the guides changed"). For the live run panel, do not generate on the live site: run the local stack with the Turnstile test keys and the sample run the e2e suite uses (see e2e/11-live-view.spec.ts) and capture the progress panel and the done banner; caption it honestly as a local sample run. Save under docs/screenshots/ as PNG, each under 400 KB (crop, do not scale up), no personal data in any shot. Put three or four in the README where the TO FILL mark is, with one-line captions and alt text. Replace older README screenshots that show the old UI and delete image files nothing links to any more (list what you deleted).

## 2. Numbers: recount every one from the repo at main, do not trust this list
- Library: the live API returns 101 guides (13 hand-checked, 87 batch drafts, 1 from a live run); say it the way the home scope line does.
- Hand checks: data/report.json (I expect 621: 234 confirmed, 376 corrected, 11 could not verify).
- Verifier share on the 13 hand-checked guides: I expect 461 of 641 now (GitHub 28 of 33) after pull request #58 verified two pending claims; README.md and docs/evidence.md say 459 of 641.
- Drafts: 1,437 of 2,218 confirmed, 16 under half (count from data/batch/guides).
- Tested by us: count level tested in data/guides/github.json (I expect 12).
- Pull requests: recount merged, reviewed before merge, test-merged only (gh pr list --state merged --limit 100; a reviewer comment before mergedAt). Last count was 53, 34 and 19 before #57; since then #57, #53, #55 and #58 merged, all reviewed. Update README.md "Who built this", docs/how-i-used-agents.md, and keep one TO FILL mark for the last recount at submission.
- Specs: count the non-template files in docs/agents/specs on main.
- grep README.md and docs (not docs/agents/specs, not docs/measurements) for every older value of these numbers and fix each place.

## 3. The final test table (README.md "TO FILL: final test table")
A small table with real numbers and where each comes from: unit tests (run npm test once and quote the count; I expect 785), typecheck and build (run them), the browser suite on the deployed site (the last full run at main 0a2e22b was 86 passed, 20 skipped, 0 failed; the 20 skipped are the live-generation specs that need a human Turnstile click; a re-run at the current main is in progress and I will send you its counts: leave a TO FILL for it if it has not arrived), the eval (the newest run's row from data/report.json or /report: quote pass and fail honestly, the agent does not meet our own bar), the red-team (docs/redteam.md), the fresh-clone test (docs/fresh-clone.md: quote what is there and mark it "to be re-run from the final commit"), the secret scan. No number without a source.

## 4. What changed on the site that the docs may still describe the old way
Read the live pages and fix stale descriptions: the guide summary card (short stage sentences, "Start today on Composio" for managed apps, no chips on the hand-checked verdict line), the agent brief (three-line example; the redirect rule now points at the auth config form; MCP guides say Composio registers the client), /report (summary first), home (scope line, row notes "pages unreadable" and "most claims not backed by their source"), the done banner. docs/demo.md: check every line the presenter reads against the live site (what they will see, in order); the live inputs must still be apps that are not in the library and not in docs/redteam.md (YNAB, FreshBooks, Google Classroom, Contentful, "Clio Manage": check the live API that none exists) and never run them.

## 5. Leave these TO FILL marks, reworded if needed
Repo visibility (the owner makes it public on Tuesday); the Google and Slack setup attempts (not done yet: only GitHub is); the last pull-request recount; the fresh-clone re-run.

## Rules for the text
First person (the owner's voice), plain words, short sentences, no sales tone. Run the humanizer skill (humanizer:humanizer) on every changed line. In the pull request body list every number with its source and every changed line group. npm test once, secret scan, push, worker_done with the TO FILL marks that remain and your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
