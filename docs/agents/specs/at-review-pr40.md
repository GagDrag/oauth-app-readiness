# Independent review of pull request #40 (the batch runner)

You are an independent reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #40 (gh pr view 40; gh pr diff 40; check the branch out). Read-only for the product: do not edit the branch, merge or deploy. No API spend: never run the script against the real agent. Do not load the live site's home or library page and run no remote D1 command.

The script (scripts/batch.ts) will spend up to 40 USD of the owner's money running 87 apps through the live agent and verifier, and its output is published. The owner's rules: most-requested apps first (rank order in data/batch/list.json); retry a failed run once; do not publish a guide that still fails validation; a cap in USD that must hold; a batch file must never replace a hand-checked guide; every outcome kept, failures included; Asana and Discord are regenerated. Brief: docs/agents/specs/aq-t17-batch.md on main. Try to make it lie or overspend.

Check, with tests you write in a scratch folder (not committed) and by breaking rules on purpose to see its tests fail:
1. The cap. Can any sequence overspend --max-usd: concurrency 3 with three expensive runs in flight, a retry started at the edge, a run that costs far more than the median, failed runs, a restart of the script that forgets earlier spend, a results file that is missing, corrupt or edited? What does it assume a run costs before it starts, and what if the real cost is double?
2. Order and resume: rank order under concurrency; an interrupted run (kill it mid-flight) leaves no half-written guide file and no double-counted cost; a second start skips what is done and retries only what the rules allow (is a failed app retried again on every restart, forever?).
3. Validation: is the guide checked exactly as the live path checks it before settling (fn/handler.ts and the settle route's guards), including the size limit and the badge? Can a guide with a "Tested by us" level, a hand-checked badge, a wrong slug, or zero sources be written?
4. Hand-checked guides: the script refuses the 13 slugs; the loader refuses a batch file with a hand-checked slug or badge; the database guard stops an agent upsert replacing a hand-checked row. Try each with a crafted file against a local database.
5. The loader change: what a remote load does to existing rows (Asana, Discord, the 13), to updated_at and to anything the live site reads; and how many rows it reads and writes. Note that a separate urgent pull request is changing the guides table (index columns) and the loader; list what in this pull request will conflict.
6. Secrets and logs: nothing prints the key; the results file and logs hold no secret; the console output is safe to commit.
7. npm ci, npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh.

Post one comment on the pull request (gh pr comment 40 --body-file <file>, written with your file tool): blockers first, then should-fix, then nits; for each, the smallest fix. Then report with worker_done and your context percent. Short: no praise.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
