# Fact-check of the README draft (pull request #32)

You are a fact-checker for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Check the README in pull request #32 (gh pr view 32; git fetch, then git show origin/GagDrag/t19-readme-draft:README.md). Read-only: do not edit, commit, push, merge or deploy. No API spend.

The README is what the graders of this take-home read first, and its rule is that every number and every claim about the product comes from a file in the repo, a pull request or the live site (https://oauth-app-readiness.ojassuniljoshi.workers.dev). Check that it holds:

1. Every number: open the file or page it links to (or the one it must come from) and compare. List each number as right, wrong (give the right value and where it is) or cannot find the source. Include the eval table (three runs, nine checks: eval/results, docs/measurements/t16.md, data/report.json and /report on the live site), the hand-check counts, the verified counts (GET /api/guides on the live site), the CPU numbers (docs/measurements/cpu.md), the judge flip counts, the research-round numbers, money and time.
2. Every link: relative links must point to a file that exists on the branch; anchors must match a heading; pull request and site links must open.
3. Every claim about how the product behaves (the evidence levels, what the verifier does, the spend guards, the order of checks, what the agent brief says, what "Hand-checked" means): find the code, test, spec section or ADR that backs it and say whether the sentence is exact, loose or wrong. Open pull request #30 (not merged) would change how citations work; the README must describe what is on main and deployed.
4. The five things the reviewers caught: open each pull request's comments (gh pr view N --comments) and check the README tells it as it happened.
5. The Dev and test commands: run them where they need no secret and no deploy (npm ci, npm test, npm run typecheck, npm run build); say which you could not run and why.
6. Tone: list any sentence that sells, overclaims or hedges where a plain statement would do. Do not rewrite the README; quote the sentence and say what is off.
7. Anything a grader would want on the first screen that is missing, in at most three lines.

Post one comment on the pull request (gh pr comment 32 --body-file <file>, written with your file tool): a table of wrong or unsourced numbers first, then loose or wrong claims, then broken links, then tone. Then report with worker_done. Short: no praise.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

