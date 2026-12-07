# Verifier follow-ups from the review of pull request #50

You are a builder for the repo GagDrag/oauth-app-readiness, on a new worktree from main (8e36c77 or later). Read first: the review of pull request #50 (gh pr view 50 --json comments -q ".comments[-1].body"), agent/verify.ts and agent/verify.test.ts, shared/slug.ts and its tests. No API spend, no model calls, no remote commands. Tests first, the smallest change for each, one pull request, do not merge.

1. Should-fix 1: an exact match can start or end mid-word, so the matched page text sent to the model can lose part of a page word ("unable to publish" sent as "able to publish"). Widen the matched span to whole words (step the start back and the end forward while the neighbouring character is a letter or digit). Tests: "unable", "unnecessary", a match at the very start and end of the page.
2. Should-fix 2: the lower-cased page and the page text can differ in length (the dotted capital I becomes two code units), which shifts the matched span and the excerpt. Build the lower-cased text so it keeps its length, the same for the quote; test with 30 of those letters before the match.
3. Nit: a fuzzy window keeps the first best window, so a word just after the matched words can be dropped ("... nineteen not required" sent without "not required"). Prefer a window that keeps the trailing words (the reviewer suggests the last best or the tightest); with item 1's whole-word rule, show the reviewer's case now sends the page's "not required".
4. Nit: "localhost." and "LOCALHOST." (trailing dot) still give the slug localhost and would start a paid run: refuse them like localhost; "foo.localhost" too.
5. Nit: a claim with one source cut off by the request cap and another that failed comes back "could not re-check": keep that behaviour, and make README's sentence about the cap true for it (one clause).
6. Nit: the verifier log line counts capped URLs as fetched: count only finished fetches.

Then: scripts/fetch-check.ts on data/guides with main's code and yours, back to back twice: no hand-checked URL may differ (say the counts). npm test (three times), npm run typecheck, npm run build, npm run build:fn, bash scripts/secret-scan.sh. Report with worker_done: one line per item, the counts, your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
