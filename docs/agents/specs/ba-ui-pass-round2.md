# UI/UX pass, round 2: review fixes on pull request #43

You are a fresh designer and front-end builder taking over pull request #43 (branch GagDrag/ui-ux-pass, this worktree) in the repo GagDrag/oauth-app-readiness. The first builder's session is full. Read first: the pull request body and the independent review on it (gh pr view 43 --json body,comments), docs/agents/specs/ar-ui-ux-pass.md on main's checkout if present (the original brief: the owner wants the site CLEAN and very clear for a developer who has never seen it; the rules in it still hold: web/ only, no new dependencies, words that tests and docs/demo.md quote stay, no API spend, never submit the form on the live site), GLOSSARY.md, docs/e2e.md.

Three plugins are switched on in this worktree: taste-skill, impeccable, emil-skills (and modern-web-guidance). Say in your first status line whether you can see them. Use impeccable's audit and the emil review-animations check again on what you change.

The owner has the link and judges the look from the screenshots; do not merge. Everything runs on a local dev server (README, Dev section; local database; Turnstile test keys; no API key). Since this morning the library holds 100 guides: 13 hand-checked and 87 agent drafts (npm run load:local loads them all), and no app is left in "Not generated yet".

## Do, in this order

1. Merge origin/main (6ee0d5f or later) into the branch. The review says how the conflicts resolve: keep main's per-group tbody and rowgroup headings ("Hand-checked guides", "Agent drafts, not hand-checked", "Not generated yet"), drop groupStarts with its tests and .group-start, use badge-<badge> for the chip, fix web/home/index.test.ts (the row helper needs badge; the sort test follows main's order). The badge text for agent guides is now "Agent draft, not hand-checked"; /method and the agent brief changed too. Main also has a 60 s browser cache on /api/guides and the index now reads columns.
2. Review blocker 1: a failed bot check on home must show a plain message and a way forward; a check that needs a click must say so; nothing may say "wait" forever. Test each Turnstile test key state.
3. Review should-fix 3 to 9, all accepted: no run panel when no run started (409, 429, 503, 403, 500); the empty-state line is true with filters and with URLs or aliases (use the same normalise the Worker uses, shared/slug.ts, so a URL or alias of a library app opens its guide at once); partial names: word the help line so it promises only what happens (an exact name opens the guide), and do not open a guide on a partial match; scroll padding so the sticky column never covers the focused link; the /report headline is red only for Fail; the route fade must not make the full-page screenshot of /report time out (drop the fade if that is what it takes); spec 11 asserts the exact counts.
4. Nits, all accepted: spec 2 keeps its exact link rule and leaves the section list out of it; no layout jump when the run panel becomes the result panel; the Print button border meets 3:1; fix the pull request's claim about button heights or the button.
5. Mine: on /report at 1280 the "Result" column of the Pass criteria table is cut off on the right ("10 not judged (10 no gui..."). Text must wrap inside the table; check every table on /report at 1280 and 360.
6. One hundred rows: the home page and its search with 100 guides at 360 and 1280 (the three groups, the sticky headings, the count line, typing speed), and a draft guide page with the long badge. The second group is now 87 rows long: make sure a developer still sees at a glance that the first 13 are the trusted ones.
7. Tests: npm test, typecheck, build, secret scan; the browser suite on the local server (say the counts for this branch and for main on the same server). Add tests for what you fix (the failed bot check state, no panel on refusals, URL and alias matching).
8. Retake the "after" screenshots (same set, 360 and 1280, now with 100 guides) into docs/ui-pass/after, update the pull request body: what changed in round 2, one line per review item, and the before and after tables.

Report with worker_done: the link, one line per item, test counts, anything for me to rule on. If your context passes about 70 percent, write docs/agents/ui-pass-handover.md, push and report.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
