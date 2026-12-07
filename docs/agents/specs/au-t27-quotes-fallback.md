# T27: quotes path as the second research attempt (hybrid of main and PR #30)

You are a builder for the repo GagDrag/oauth-app-readiness, picking up work another agent started in this worktree before its session died. You are on branch GagDrag/t27-quotes-fallback (from origin/main at 4851623). There are uncommitted changes: agent/parse.test.ts (new tests, 7 red as expected, written by the previous agent) and agent/fixtures/research-linkedin-quotes.jsonl. Read them first, keep what is right, commit early. No API spend until the master says go. Do not load the live site's home or library page; no remote commands.

## Background

- On main, the research call relies on the API's citations: each claim line gets its sources from citations the API attaches. In eval run 3 (docs/measurements/t16.md), 7 of 18 research requests came back with no citation at all; main then restarts the research once ("The sources did not come through. Researching again.") and fails the run if the second request is uncited too (LinkedIn got no guide that way).
- Pull request #30 (branch GagDrag/t26-citations-reliability, open, NOT merging) replaced API citations with code-checked quotes: each claim line carries a URL and an exact quote; code keeps it only when the URL is a page that request fetched (or a search result it saw) and the quote, at least 20 characters, is in the page text; a zero-source guard fails the run when nothing is proven. Eval run 4 on it (docs/measurements/t26.md on that branch, and the PR body): no failures and no restarts in 13 apps, but key facts stated fell from 27 to 20 on the same 11 apps and unverified guide claims rose from 76 to 131. The owner's rule was to merge only if key facts did not fall, so it stays unmerged.

## The job

Get main's facts and #30's reliability by using #30's path only where main's path fails.
1. Main's research request stays the first attempt, byte for byte the same request (prompt, tools, parsing, levels from API citations). The existing tests are the proof; add one that pins the first request's prompt and options.
2. Where main today restarts after an uncited request, make the second attempt the code-checked-quotes request from PR #30 (take its prompt, parser mode, quote check and zero-source guard from that branch; read git diff origin/main...origin/GagDrag/t26-citations-reliability -- agent/ and bring over only what the second attempt needs). A run fails only if both attempts produce nothing provable, with today's message.
3. The live view and the events stay as they are: the restart message still shows; no new event types. A claim proven by a code-checked quote gets its level from the same rules (official domain or not; Composio's docs for claims about Composio), and the verifier runs on it as on any other claim.
4. Tests first, with fixtures and a fake client (no API): first attempt cited, nothing changes; first attempt uncited, the second is the quotes request and its proven lines become the claims; both empty, the run fails; cost and usage of both attempts are counted; the number guard and the writer work on the second path's output; a quote that is not on a fetched page is dropped.
5. npm test, npm run typecheck, npm run build, npm run build:fn, bash scripts/secret-scan.sh. Push, open a pull request (do not merge).

## Report (worker_done)

- What changed, test counts, and what could make the FIRST path differ from main (it must not).
- From run 3's console log and result file (docs/measurements, eval/results): how often the second attempt would have been used, and your estimate of cost and time per guide for the hybrid.
- The exact command for the paid check (a full 13-app eval run, about 3 USD, same harness as runs 3 and 4, --max-usd 4.5) so I can send "go" when the owner agrees; the result file must record which agent it measured (branch and commit).
- Your context percent. Above about 75, write docs/agents/t27-handover.md, push and say so.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
