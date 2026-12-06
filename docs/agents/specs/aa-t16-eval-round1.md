# T16, first round: run the evals on the 13 hand-checked apps

You work in the repo GagDrag/oauth-app-readiness on a new branch from main. Your ticket is docs/tickets/T16-eval-gate.md: read it, then docs/spec.md sections 6, 10 and 12, eval/ (run.ts, harness.ts, compare.ts, judge.ts), scripts/build-report.ts, agent/ (run.ts, research.ts, write.ts, prompts/) and docs/measurements/t00.md and t05.md. Load the claude-api skill before touching a prompt.

This is an early round, run before the setup attempts add field notes to the hand-checked guides, so the owner sees tonight how good the live agent really is. Differences from the ticket:

1. The API key is in the main checkout, not in your worktree. Run from your worktree: npx tsx --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars eval/run.ts --max-usd 4 . Never print, copy or commit that file. Run npm ci first.
2. Money: at most 8 US dollars tonight in all, counted from the result files. One full run, and a second full run only if the first fails and you have made prompt fixes you can justify from the transcripts. Stop after that whatever the result.
3. Read every disagreement, every contradicted fact and every failed app yourself, with the run's claims next to the hand-checked guide. For each, decide: the agent is wrong, the hand-checked guide or fact file is wrong or too narrow, or the comparison rule is unfair. Do not change thresholds, fact files, hand-checked guides or eval code: list those cases for the master with the evidence.
4. Prompt fixes only (agent/prompts/). Smallest change, one reason per change, and say which disagreement each one targets. Run npm test after.
5. Then npx tsx scripts/build-report.ts with the path of the result file you want published (it refuses fake or partial runs). Do not deploy: give the master the command.
6. Write docs/measurements/t16.md: the pass table per criterion (need, got, pass), median and p90 cost per guide, median and worst time to guide, retries, split judge votes, how often the writer's number guard fired, docs and community and unverified counts per app, the five worst disagreements and why, and the list for the master from point 3. Real numbers only; say what you did not measure.
7. Open a pull request against main with the pass table and the cost line in the body. Do not merge. Report with worker_done: pass or fail, per criterion, total spend, and what you recommend before the batch of 87 may run.

Known things to watch: when the number guard fires on the summary, the fallback joins several claim texts and gets long; Composio-page claims about the provider are community by design; the latency target is 90 s; an expected band of unknown is left out of the score.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
