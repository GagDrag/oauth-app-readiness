# Review pull request #45 (tests only)

You are an independent reviewer for the repo GagDrag/oauth-app-readiness. Review pull request #45 (branch GagDrag/e2e-after-batch): gh pr view 45, gh pr diff 45. Work in this new worktree; check the branch out here. No API spend, no remote commands, and do not load the live site except the one run named below.

What it claims: e2e/1-library.spec.ts expects the "Not generated yet" heading and rows only when a list entry has no guide (the library now has 100 guides: 13 hand-checked, 87 agent drafts, none missing); the test "parses a large run quickly" in agent/research.test.ts now measures CPU time over blocks of runs with a 100 ms bound instead of wall time; the default apps in specs 5 and 7 are now Basecamp and Harvest; a label was renamed in specs 9 and 10; docs/e2e.md was updated.

Try to make it lie:
1. Did any test get weaker than it needs to be? For spec 1: with a local server and a database that has some apps without a guide, the heading and rows must still be asserted (prove it: load fewer guides locally, or reason from the code and say which). With all guides present, the test must still check the two other groups and their order.
2. The parse test: read what the original guarded (Workers Free has 10 ms of CPU per request; the Worker no longer runs the agent since ADR 0011, the Vercel function does). Is 100 ms over the measured block a bound that would catch a real slowdown? Make the parser slower on purpose (quadratic, and a milder 5x) and see what fails. Run the test 5 times while something else loads the CPU.
3. Basecamp and Harvest: confirm neither is in data/guides, data/batch/guides or data/batch/list.json, and that both are real OAuth apps. Confirm nothing else in e2e/, docs/ or README still names Pipedrive or Trello as the app without a guide (list what you find; do not fix).
4. npm ci, npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh. One run of e2e/1-library.spec.ts against the live site is allowed: BASE_URL=https://oauth-app-readiness.ojassuniljoshi.workers.dev npx playwright test e2e/1-library.spec.ts

Post ONE comment on the pull request: blockers, should-fix, nits, and the line "safe to merge: yes" or "no". Then report with worker_done (two lines and your context percent). Change no code.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
