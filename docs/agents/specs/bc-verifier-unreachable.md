# Why the verifier says "unreachable" for pages that load

You are a builder for the repo GagDrag/oauth-app-readiness, on a new worktree from main (6ee0d5f or later). Read first: docs/measurements/t17.md (the batch of 87 agent drafts; the sections "Claims and verified share" and "Spot-check"), docs/measurements/t17-console.txt (the verifier lines), agent/verify.ts and its tests, agent/fetch code it uses, scripts/verify-guide.ts, docs/spec.md on the verifier, README "How far to trust a guide".

The finding: across the 87 drafts the verifier confirmed 1,345 claims, downgraded 520, disputed 22, left 11 unchecked and could not reach 320. The spot-check found that many "unreachable" pages load with plain HTTP (Vercel: 28 of 28 claims unreachable, yet the page loads; Discord's help articles answer 403 to plain fetches). A claim marked "could not re-check" keeps its level, so this does not make a guide lie, but it makes the verified share (shown on every guide as "N of M claims confirmed") lower than it should be on about 20 guides.

## Job, part 1 (no API spend)

1. From the batch guides (data/batch/guides) and the console log, list every source URL whose claims ended "unreachable", grouped by host. Fetch each with the verifier's own fetch code, from Node, and record what happens: status, redirects, content type, bytes, time, the error. No model calls.
2. Group the causes: timeouts, redirects not followed, a content type we refuse, a size cap, pages that need JavaScript, hosts that refuse plain fetches (403, bot checks), TLS or DNS errors, our own bugs.
3. Fix what is ours to fix, tests first: timeouts, redirect handling, content types, charset, size limits, an honest User-Agent that says what we are if we send none. Do NOT pretend to be a browser, and do not work around bot protection, logins or robots rules: a host that refuses us stays "could not re-check", and the report says how many claims that is.
4. Check the pass on the hand-checked guides too (scripts/verify-guide.ts has a mode for them; no model calls unless you ask me): the same fetch change must not make any page that worked stop working.
5. npm test, npm run typecheck, npm run build, npm run build:fn, bash scripts/secret-scan.sh. Pull request, do not merge.

## Report (worker_done)

- The table of causes with counts of URLs and of claims, what you fixed, and how many of the 320 claims become checkable.
- The cost and the exact command to re-run only the verifier on the affected drafts (about 0.016 USD a guide before): wait for my go before any paid run. Say how the re-verified guides would get back into data/batch/guides and what the loader does with them (the loader skips a file whose checked_on is not newer: say whether a re-verify changes it).
- Whether the deployed function (Vercel) fetches differently from Node on this machine (region, IP, headers) in a way that matters, as far as you can tell without calling it.
- Your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
