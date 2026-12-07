# UI/UX pass, round 3: red-team items on pull request #43

You are a fresh designer and front-end builder taking over pull request #43 (branch GagDrag/ui-ux-pass, this worktree) in the repo GagDrag/oauth-app-readiness. Two builders before you did the pass and the review fixes; their sessions are full. Read first: the pull request body and its comments (gh pr view 43 --json body,comments), docs/redteam.md on origin/main (a red-team of 10 unfamiliar apps; items 3, 6, 7, 10 and the "Try again" line are yours), GLOSSARY.md, docs/e2e.md. The owner wants the site CLEAN and very clear for a developer who has never seen it; the rules still hold: web/ and e2e/ only, no new dependencies, words that tests and docs/demo.md quote stay unless an item below changes them, no API spend, never submit the form on the live site, do not merge.

Three plugins are switched on in this worktree: taste-skill, impeccable, emil-skills. Say in your first status line whether you can see them, and use impeccable's audit on what you change.

Everything runs on a local dev server (README, Dev section; local database with npm run load:local, 100 guides; Turnstile test keys; no API key). Port 5173 holds an old dev server that could not be stopped: start yours on another port.

## Do, in this order

1. Merge origin/main (61db7a0 or later) into the branch. Main gained since round 2: the verifier label wording (web/method/Method.tsx, GLOSSARY, README: "could not re-check" now means the page did not load or no longer shows the quote), shared/slug.ts (one-letter input refused, a name from a host gets a capital), agent/parse.ts. Home's search uses shared/slug normalise: check it still behaves (a one-letter input must show the plain refusal message, not start anything).
2. Red-team item 3: "1 of 25 claims confirmed" reads as a bad guide when the verifier simply could not read the pages. Wherever the count shows (the result panel in web/live/Live.tsx, the guide header in web/guide/GuideView.tsx, the home table column if it fits), say both numbers in plain words when some claims could not be re-checked, for example "1 of 25 claims confirmed, 24 could not be re-checked". Keep "N of M claims confirmed" as the start of the sentence: tests and the demo script quote it. Markdown and agent-brief exports (web/lib) should say the same.
3. Item 6: a stage whose band is Unknown shows "Unknown" with "unknown" under it. Show the time text only when it adds something.
4. Item 7: the line "Moving to your own OAuth app makes every connected user reconnect." shows on every guide, in two places (the verdict card and the full Composio section), also where there is no managed app to move from (own app needed, not in Composio). Show it only for managed and managed-with-a-caveat apps. And a guide for an app that is not in Composio shows "Today: Not found. Move when: Not found. Own OAuth app: Not found.": show one plain sentence instead (the app is not in Composio's toolkit list, so you need your own OAuth app and a custom integration), using words the GLOSSARY already has.
5. Item 10: the timeline shows codes like "(url_not_in_prior_context)" and "(url_not_allowed)" in bold. Show plain words for both (the page was not fetched), keep the URL.
6. The "Try again" button on a failed run: main has white text on white (home.css sets the colour, live.css the background). Round 1 says it fixed this; prove it with a test on the failed "no sources" state at 360 and 1280 that checks the button's text contrast, and with a screenshot.
7. Line length on the guide page: impeccable flagged about 100 characters a line. Cap prose (paragraphs and list items, not tables or the verdict card) at about 75 characters, check the "On this page" column still sits right at 1280.
8. Tests: add or extend unit and browser tests for 2 to 6; npm test, typecheck, build, secret scan; the whole browser suite on your local server at both sizes (say the counts for this branch and for main on the same server).
9. Retake the "after" screenshots that changed (docs/ui-pass/after; add a failed-run one and a not-in-Composio guide: load one from the red-team if a saved guide exists in data/, else build the state in a test fixture) and add a "Round 3" section to the pull request body, one line per item.

Report with worker_done: the link, one line per item, test counts, anything for me to rule on. If your context passes about 60 percent, write docs/agents/ui-pass-handover.md, push and report.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
