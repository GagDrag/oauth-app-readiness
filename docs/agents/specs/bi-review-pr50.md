# Review pull request #50 (verifier and slug follow-ups)

You are an independent reviewer for the repo GagDrag/oauth-app-readiness. Review pull request #50 (gh pr view 50, gh pr diff 50). Work in this new worktree; check the branch out here. No model calls, no API spend, no remote commands, do not load the live site, change no code. Plain HTTP fetches of public documentation pages with the verifier's own fetch code are fine.

Background: the verifier (agent/verify.ts) re-fetches each claim's source, looks for the claim's quote on the page (whole, or piece by piece for stitched quotes: checked pieces of 4 or more words must hold two thirds of the quote's words and come in page order), and sends a model the matched text with an excerpt around it; the model confirms or downgrades. Read the two reviews of pull request #46 for the rules and the attack cases (gh pr view 46 --json comments). This pull request claims:
1. A URL that ran out of the request budget leaves its claims "not checked" (pending), not "could not re-check".
2. site() drops a trailing dot and treats shared-hosting suffixes (vercel.app, github.io and the like) as public suffixes, so a redirect between two tenants is refused.
3. scripts/fetch-check.ts keeps its first path when --out is not given.
4. data/guides/github.json cites blog.github.com for one changelog source (a permanent redirect from github.blog); nothing else in that hand-checked guide changed.
5. The model now gets the page text that matched, not the agent's wording, for whole quotes and for pieces (a 10+ word quote is matched 90 percent fuzzy, so the agent's wording could carry a "not" the page lacks).
6. shared/slug.ts: two-part suffixes (freee.co.jp gives freee), localhost and IP addresses get the existing 400; over 598 library inputs no slug changed.

Try to make it lie or break:
- Point 5 is the one that matters. What exactly is sent now: the page's own words for the matched span, with the right boundaries? Cases: the page says "do require", the quote says "do not require"; a fuzzy match that starts or ends mid-word; a quote that matches in two places; unicode, entities, collapsed whitespace; a match found in the first 300K but cut. Can the matched text ever be empty, wrong, or longer than the excerpt? Does anything else still show the model the agent's wording as if it were page text (the claim itself is the agent's, that is fine)? Do the earlier attack cases from the #46 reviews still fail safe?
- Point 1: under the cap, are pending claims ever counted as confirmed, or shown as checked? What does a guide page show for them?
- Point 2: site() on co.uk-style hosts, on IPs, on single-label hosts, on the hand-checked guides' sources: run scripts/fetch-check.ts on data/guides with main's code and this branch, back to back, and say whether any page that loaded stops loading (network noise aside: rerun a differing URL).
- Point 4: the diff of data/guides/github.json is that one URL; the quote is on the new page; the guide still validates and loads.
- Point 6: "X", "x.com", every library app's URL still open their guides; what do "co.uk", "example.co.uk", "sub.example.com.au", "[::1]", "0.0.0.0", "localhost.", "http://127.0.0.1:8787" give; anything real now refused that should work (for example "1password.com", "3m.com", "8x8.com", "t-mobile.com", "monday.com").
- README and docs/spec.md changes say only what the code does.
- npm ci, npm test (three times), npm run typecheck, npm run build, npm run build:fn, bash scripts/secret-scan.sh.

Post ONE comment on the pull request: blockers, should-fix, nits, and "safe to merge: yes/no". Then worker_done (three lines and your context percent).

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
