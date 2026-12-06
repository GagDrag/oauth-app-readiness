# Review pull request #21 (T24: agent run on one Vercel function, Worker proxies and settles)

You are a code reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #21 (gh pr view 21, gh pr diff 21; git fetch, then read with git diff origin/main...origin/GagDrag/t24-vercel-agent-run or check the branch out read-only). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is docs/agents/specs/ag-t24-vercel-agent-run.md (read it first: it holds the owner's design and the eleven requirements), docs/adr/0011-agent-run-on-vercel.md and the PR body. For everything about Vercel use the Context7 tools (resolve-library-id, then query-docs, one concept per query) and do not judge from memory: the builder could not test on a real Vercel deploy and says two things rest on the docs (Vercel picks up the .vercel/output folder the build writes; its Node launcher accepts the (req, res) handler). Check both against the docs, plus the max duration on the Hobby plan, streaming from a Node function, and work that goes on after the client has gone.

This change moves the paid model calls behind a public URL and adds an internal write route to the database. Attack it:
- The function: can anyone without the secret make it do anything (run, spend, post)? Empty or missing secret in the environment: does it fail closed? Constant-time compare, POST only, body cap, query validated with the Worker's rule? Does it post only to the Worker URL from its environment? Can the secret reach a log, an error message, the stream or the browser?
- The settle route (POST /api/_internal/settle): wrong or missing secret, a run that is not running, a second post, a slug that does not match the run, a hand-checked guide, an oversized body, a guide that is not valid JSON or not a guide. Can a forged or replayed post overwrite a guide, change a finished run, or lower the recorded spend? Is it reachable from the browser in any way that matters?
- Money: the reserve, the daily cap and the per-IP limit still hold when the function fails before the stream, dies in the middle, or never posts. Is the real cost always recorded, for success and failure? Can a run be started without a reserve? The measure route skips only Turnstile and the per-IP limit: prove it, and that its token check fails closed.
- "Verified guide saved before done": can the browser ever get done when the save failed? What does the user see when the function is down or slow?
- Worker CPU: every Worker request must stay under 10 ms. Read the proxy path and the settle path: anything that touches the stream chunks, parses the guide, or loops over it?
- Nothing else changed: the event shape the browser reads, agent/ internals, the Turnstile and limit checks. No Worker code reads ANTHROPIC_API_KEY.
- vercel.json and the build: nothing secret, no paid feature, the Vite app is not built or served by Vercel, no source file is public on the Vercel URL.
- The owner commands in the PR body: are they complete, in a safe order (generation never open to the public before the secrets are set), and do they print no secret?
- Run npm ci, npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh. Break two of the new rules locally to see a test fail, then restore.
- Do not make real API calls and run no vercel or wrangler remote command.

Read-only: do not edit, commit, push, merge or deploy. Post your findings as one comment on the pull request (gh pr comment 21 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, nit), file and line, what is wrong, a concrete failure, the smallest fix. End with merge, merge after the listed fixes, or do not merge. Short: no praise.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

