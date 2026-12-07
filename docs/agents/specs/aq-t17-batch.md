# T17: the batch of 87 agent drafts (owner decision of 7 Dec)

You are the builder for the batch in the repo GagDrag/oauth-app-readiness, on a new worktree from main. Your ticket is docs/tickets/T17-batch.md; read it, docs/spec.md sections 9 and 12, docs/adr/0003, docs/measurements/t16.md, README.md and GLOSSARY.md first. This brief overrides the ticket where they differ.

The owner decided this morning (their words): "The eval gate is our own quality bar, not part of the brief. The brief's goal is a library of 100 guides, so we do the batch. Do not hide the failed eval." And: "run the 87-app batch through the same agent and verifier, cap 40 USD. Publish each guide labelled "agent draft, not hand-checked" with its verifier evidence levels, listed below the 13 hand-checked guides. Retry a failed run once; do not publish a guide that still fails validation. Run the most-requested apps first, so that if the cap or the clock stops it early, the most useful guides are already in. Floor: at least 50 guides in the library (hand-checked + drafts) before submission; target all 100. Report the success rate, cost and time." Asana and Discord (already in the live library from test runs, and in the list at ranks 8 and 10) are regenerated with the batch.

Two pull requests, in this order. Do not merge either; report each with worker_done.

## Pull request A (small, first, within the hour): the label, the listing, the decision record

1. The badge for agent guides reads "Agent draft, not hand-checked" wherever a user sees the badge today (guide header, library row, Markdown export, the Method page entry, anything else you find with a search for the current label). Decide with GLOSSARY.md whether the term itself is renamed or only its label; write the glossary entry so the two cannot drift, and keep every other word of the Method page true.
2. The library lists the hand-checked guides first, then the agent drafts under their own heading, then the apps still on "Generate on demand". Each draft row shows its verified share as it does now.
3. ADR 0012: the owner's decision, superseding the part of ADR 0003 that held the batch until the eval passes. Say what stays (every eval run published, FAILs included; the label; the verifier's levels; hand-checked guides are the trusted ones) and why (the brief asks for a library; the eval is our own bar). Update docs/spec.md sections 9 and 12 and any sentence in the spec that says the batch waits for the gate. Do not touch README.md (the README writer does that after the batch has numbers).
4. Unit tests and browser tests updated for the new label and grouping (the browser tests run against the live site, so say which will fail until I deploy). A UI worker is redesigning web/ in parallel: keep your change to web/ as small as possible (text and order, no new styling beyond a heading).
5. npm test, typecheck, build, secret scan, push, pull request, worker_done.

## Pull request B: scripts/batch.ts, tested with a fake agent, then the paid run when I say go

1. Tests first (a fake runGuide): rank order from data/batch/list.json; skips an app whose file already exists unless --redo is given; one retry after a failed run and no more; a guide is written only if it passes the same validation the live path uses (the Guide schema and the checks the Vercel function applies before it settles); the spend cap: --max-usd N stops before the next run could cross N, counting failed runs' cost too; a small --concurrency (default 3); it can be stopped and started again without redoing or double-counting; every app ends in a results file (data/batch/results.json: slug, rank, outcome, attempts, cost, seconds, claims, confirmed, error) that is kept, failures included.
2. Output: data/batch/guides/<slug>.json, loaded by the existing loader (scripts/load-guides.ts) as agent guides. Check the loader and the database guards: a batch file must never overwrite a hand-checked guide, and the 13 hand-checked slugs must be refused by the script itself. Asana and Discord rows that exist in the remote database today must be replaced by the batch's files; tell me what the remote load will do to them.
3. The run uses the same agent and verifier as the live site (runGuide plus the verifier pass, as fn/handler.ts does it). Pull request #30 (code-checked quotes) is being measured now and may merge before the batch; your script must not depend on which one is on main. Do NOT start a paid run until I send "go": then merge origin/main, run with --max-usd 40 using the API key the way the eval workers do (--env-file pointing at the main checkout's .dev.vars; never print it, never copy it), and watch it: if the first ten apps fail more than three times, stop and report instead of spending on.
4. After the run: docs/measurements/t17.md with the success rate (first try, after retry, failed), total and median cost, median and worst time, claims and confirmed share per guide, the failures with their reasons, and five guides spot-checked against their sources by an independent sub-agent (a table; nothing in a draft is fixed by hand). Then push the guides, the results and the measurement, and hand me the exact load command. I run remote loads and deploys.

Say your context percent in each report; above about 80, write a handover file in docs/agents/ and say so.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
