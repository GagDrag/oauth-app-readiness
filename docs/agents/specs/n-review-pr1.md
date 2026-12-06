# Review pull request #1

You are a code reviewer for the repo GagDrag/oauth-app-readiness. You are in the worktree of the branch t00-walking-skeleton. Review pull request #1 (branch t00-walking-skeleton against main). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is docs/tickets/T00-walking-skeleton.md and docs/spec.md. The standards side is the "Ground rules" block of the ticket, GLOSSARY.md (its words must be used exactly in user-facing text) and docs/adr/.

Do these yourself as well:
- git fetch, then read the diff with git diff origin/main...HEAD (or gh pr diff 1).
- Run npm ci if node_modules is missing, then npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh, and paste the summaries.
- Check that the tests the ticket lists as "write first" exist and would really fail if the rule they cover were broken (pick three and reason it through, or break the rule locally and restore it).
- Look for: secrets or keys in any file or fixture; anything that renders fetched or model text as HTML; SQL built from strings; unbounded work per request on the Worker (Free plan, 10 ms CPU); error paths that hide failures; text a user sees that is not plain and short; abstractions, options or files the ticket did not ask for.
- The temporary route in worker/measure.ts: confirm it fails closed (no work, no API call) when the MEASURE_TOKEN secret is not set or the token is wrong, because the master may merge before the route is removed.
- docs/measurements/t00.md: check that its headline numbers match its own tables, and that nothing in it is stated as measured when it was not (the Worker CPU time is not measured yet).
- Four other builders are already building on shared/guide.ts, shared/events.ts, shared/composio.ts, shared/slug.ts and agent/run.ts. Flag anything in those contracts that will be expensive to change later.

Rules: read-only. Do not edit, commit, push, merge, deploy or run any remote command. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. If you use sub-agents, tell each one never to run any orca orchestration command; only you report.

Deliver: post your findings as one comment on the pull request (gh pr comment 1 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, or nit), file and line, what is wrong, a concrete failure it causes, and the smallest fix. End with a clear recommendation: merge, merge after the listed fixes, or do not merge. Keep it short: no praise, no summary of what the code does.
