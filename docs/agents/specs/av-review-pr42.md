# Independent review of pull request #42 (hybrid research: main first, quotes path on the retry)

You are an independent reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #42 (gh pr view 42; gh pr diff 42; check the branch out). Read-only for the product: do not edit the branch, merge or deploy. No API spend: no call to the real model. Do not load the live site's home or library page; no remote commands.

Background: on main the research call relies on citations the API attaches; when a request comes back with none, main restarts the research once and fails the run if the second is uncited too (docs/measurements/t16.md, run 3: 7 of 18 requests uncited, LinkedIn got no guide). Pull request #30 (open, not merging) replaced API citations with quotes checked in code and had no failures, but stated fewer key facts (docs/measurements/t26.md on its branch). Pull request #42 keeps main's request as the first attempt and uses #30's quotes request only as the retry. The claim that matters: the first attempt is byte for byte main's, so the facts cannot fall, and a run now fails only when both attempts prove nothing.

Try to make it lie. Check, with scratch tests and by breaking rules on purpose to see its tests fail:
1. The first attempt: is the request (model, prompt, tools, options, parsing, levels) truly identical to main's? Diff the code paths, not only the hash test; what does the hash cover and what not (parser, levels, the claim table, the writer's input)? Run main's own tests' fixtures through both and compare the events and the guide.
2. The retry: a claim line is kept only if its URL is a page that request fetched (or a search result it saw) and its quote of at least 20 characters is in the page text. Try: a quote from a different page; a URL the request never read; a quote that matches only after whitespace or case changes; a quote under 20 characters; a quote split across lines; HTML entities; a redirect; a page on a look-alike domain; a line that carries a number the quote does not. What level does each surviving claim get, and can a forum page come out as "Docs say"?
3. Mixing: can claims from the uncited first attempt leak into the guide without sources, or be counted as sourced? The claim ids (c6 onwards): can ids collide or the writer reference a dropped claim?
4. The failure rule: "fails only if the retry has 5 or more claims and none proven". What happens with 1 to 4 claims and none proven, or zero claims? Can a guide with zero sources be saved?
5. Cost, usage and time of both attempts are counted in the run's cost (the spend cap depends on it), also when the retry throws.
6. The events and the live page: no new event type; the restart message; nothing the web code has to learn. The Vercel function path (fn/) builds and behaves the same.
7. The verifier on the retry's claims: it re-fetches pages; a quote the code proved is on the page, so can the verifier still downgrade it, and is that right?
8. npm ci, npm test, npm run typecheck, npm run build, npm run build:fn, bash scripts/secret-scan.sh.

Post one comment on the pull request (gh pr comment 42 --body-file <file>, written with your file tool): blockers, should-fix, nits, each with the smallest fix; then one line on whether a paid 13-app measurement of this branch would measure what the author says. Then worker_done with your context percent. Short: no praise.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
