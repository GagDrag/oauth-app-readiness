# Review pull request #16 (judge fixes, partial verdict, re-judge, run history)

You are a code reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #16 (gh pr view 16, gh pr diff 16; fetch and check out its branch read-only, or read with git diff origin/main...origin/<branch>). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is docs/spec.md section 10 (the pass line), docs/measurements/t16.md (the bugs this fixes) and the PR body. Load the claude-api skill and check the judge's request (model id, structured output shape, parameters) against it.

This code decides whether the product may say "the live agent passed its evals", and the report page is public. The first round failed honestly, 7 of 9. Try to make the new code lie, in either direction:
- The judge now answers keyed fact_1..fact_n, drops malformed votes and takes the majority of valid votes. Can one valid vote out of three now decide a fact? What is the minimum number of valid votes, and is "not judged" kept apart from "missing" everywhere, including the pass rule's denominator (65 stays 65)?
- The new partial verdict counts as not stated. Check it cannot count as stated anywhere (compare.ts, the report rows, the page), and that stated plus partial plus missing plus contradicted plus not judged always equals the number of facts.
- --rejudge: can a re-judge be mistaken for a fresh run, or hide the run it re-judges? Is it marked in the data and on the page? Can it re-judge guides from a different run than it names?
- Run history: data/report.json keeps every real run, FAILs included. Can a failed run be dropped, reordered or overwritten by a later one? Are fake and partial runs still refused? Does the page show the latest run's verdict from eval_run.passed and never rebuild the rule?
- The judge prompt: guide text is untrusted. Is the quoted sentence still checked against the guide text in code?
- The pass line in spec section 10 against eval/compare.ts, threshold by threshold. The builder says the spec's field table still lists only stated, missing and contradicted and says three votes: list the exact spec lines the master should change.
- Run npm ci, npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh. Break two of the new rules locally to see a test fail, then restore.
- Do not make real API calls.

Read-only: do not edit, commit, push, merge or deploy. Post your findings as one comment on the pull request (gh pr comment 16 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, nit), file and line, what is wrong, a concrete failure, the smallest fix. End with merge, merge after the listed fixes, or do not merge. Short: no praise.

## Rules for this session


- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1, no secrets): hand the master the exact command. No logins, no new accounts, no payments.
- Money: spend only what the spec allows, count it from result files, and stop at the cap.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- Before every push: npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh. Open a pull request against main; the master test-merges, reviews and merges.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. No sub-agent that only waits or polls. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
