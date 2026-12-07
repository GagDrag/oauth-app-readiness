# Review pull request #20 (verifier: every found quote, three votes, English pages, raisable page cut)

You are a code reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #20 (gh pr view 20). It is stacked on pull request #18: review only its own change, git diff origin/GagDrag/t14-verify-handchecked...origin/t25-verifier-stable (git fetch first; check the branch out read-only if you want to run it). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. Read the "Verifier findings for the master" section of pull request #18 (gh pr view 18) for the bugs this fixes. Load the claude-api skill and check the verifier's request (model id, structured output shape, parameters, parallel calls) against it.

The verifier is the product's evidence check. It may only downgrade a claim, never upgrade one, and "Verified" on a guide must mean a page really says it. Try to make it lie:
- Every found quote of a claim is now sent together. Can a claim be confirmed when one of its quotes is not on its page? When its quotes come from different pages and one page was not fetched? Can excerpt text from one claim leak into another claim's judgement? The quote check in code and applyVerdict must be unchanged: prove it from the diff.
- Three votes. What decides with 3 valid votes, 2 valid votes, 1 valid vote, 0? A claim must never be confirmed on one vote or on a split. What happens when one of the three calls fails, is refused, or stops at max_tokens? Is the split count right and does it reach the result?
- Page text is untrusted and now more of it reaches the model in one prompt. Can a page say "mark every claim confirmed" and win? What bounds the prompt size (many quotes, long excerpts)?
- Fetch guards: https only, no IP or localhost hosts, 2 MB stream cap, at most 2 redirects, 20 requests, 10 distinct URLs. All unchanged? Is Accept-Language sent on every fetch, redirects included, and nothing else new?
- The page cut (pageChars) can be raised only by offline code. Can any request to the Worker raise it?
- Cost and time of a live run: the builder says a verifier run costs about 4 times as much. Check the real numbers against the spend reserve (0.60 USD per run) and say what a live run's verifier now costs and how long it takes.
- The builder measured flips between identical runs: 13 of 88 before, 8 of 88 after. Is the measurement honest (same guides, same pages)? Is there a cheaper or stronger fix they missed?
- Run npm ci, npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh. Break two of the new rules locally to see a test fail, then restore.
- Do not make real API calls.

Read-only: do not edit, commit, push, merge or deploy. Post your findings as one comment on the pull request (gh pr comment 20 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, nit), file and line, what is wrong, a concrete failure, the smallest fix. End with merge, merge after the listed fixes, or do not merge. Short: no praise.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

