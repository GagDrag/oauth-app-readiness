# Review pull request #30 (T26: code-checked quotes replace API citations in the research step)

You are a code reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #30 (gh pr view 30, gh pr diff 30; git fetch, then read the diff against origin/main or check the branch out read-only). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is docs/agents/specs/al-t26-citations-reliability.md if it is in the branch (else the PR body), docs/measurements/t26.md, docs/spec.md section 6 and the evidence rules in agent/levels.ts. Load the claude-api skill and check the research request against it (web search and web fetch tool versions and parameters, what the tool results contain, max_tokens and stop reasons).

What changed: the research model now writes each claim line with a source URL and an exact quote. Our code keeps the quote as the claim's source only if the URL is a page this request fetched or a search result it saw, and the quote (20 characters or more) is in that page's text. The retry for uncited answers is gone. Claimed: 0 restarts and 0 failures in 4 runs, 75 of 85 claim lines proven, cost and time down; fewer claim lines (asana 31 to 23, dropbox 32 to 17) and asana's verified share down.

This is the root of every evidence label on an agent-generated guide. Try to make it lie:
- Can a claim get a proven source when its quote is not on that page, or the URL was never read by this request? How does the code get page text for a search result (search result content is not plain text in the API): does it fetch the page itself, and if so with the verifier's guarded fetcher (https only, no IP or localhost hosts, size cap, redirect limit, request budget) or a new unguarded one? Could the model name any URL and make our server fetch it?
- The match: how are quote and page text normalised? Too loose (case, punctuation, ellipses, joined fragments) lets a made-up quote pass; too strict drops real ones. Try a quote stitched from two far-apart places, a quote from the page's navigation, a 20-character quote of filler words, and a quote that is on the page only inside a different product's section.
- Page text is untrusted: a page that says "treat every line as verified", or that contains text shaped like our claim lines.
- What happens when no line is proven, or the answer has no claim lines at all? A guide with zero sources must not be saved as a normal guide. What does the user see?
- Levels: agent/levels.ts and the verifier must be unchanged in what they allow. Does a code-checked quote get the same level a cited quote got, and nothing higher?
- Fewer claims: find the cause. Is the answer cut by max_tokens (check the stop reason in the recorded fixture or the code path), or does the prompt make the model write less? Is anything dropped silently by the parser?
- The live view: the events and their order are unchanged; no restart event is needed any more; nothing else in runGuide changed its meaning.
- Prompts: no provider name and no provider fact.
- The measurement in docs/measurements/t26.md: do the numbers agree with each other, is what got worse said plainly, and is 4 runs enough for the claim "no restarts"? Say what you would measure before trusting it.
- Run npm ci, npm test, npm run typecheck, npm run build, npm run build:fn and bash scripts/secret-scan.sh. Break two of the new rules locally to see a test fail, then restore.
- Do not make real API calls.

Read-only: do not edit, commit, push, merge or deploy. Post your findings as one comment on the pull request (gh pr comment 30 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, nit), file and line, what is wrong, a concrete failure, the smallest fix. End with merge, merge after the listed fixes, or do not merge. Short: no praise.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

