# Independent review of pull request #43 (UI/UX pass)

You are an independent reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #43 (gh pr view 43; gh pr diff 43; check the branch out). Read-only for the product: do not edit the branch, merge or deploy. No API spend. Do NOT load the live site's home or library page (the database is near its daily row limit): everything runs on a local dev server (README, Dev section: local database, Turnstile test keys, no API key). No remote commands.

The pull request restyles web/ and changes some behaviour. The owner judges the look from the screenshots; you judge whether it works, stays true and stays accessible. Try to break it.

1. Behaviour changes, each tried by hand in a real browser (Playwright, headed or not) at 360 x 640 and 1280 x 720:
   - The home search box now filters the library as you type, and an exact library name opens the guide with no bot check. Try: an exact name, a name with different case or spaces, a partial name plus Enter, an app on the list without a guide, an app not on the list, a URL, empty input, very long input, HTML in the input, the browser's back button after each, and the filters combined with the search. Does anything start a paid run that the old page would not have, or skip the bot check for a run?
   - The bot check is hidden unless it needs a click (web/live/Turnstile.tsx). Read Cloudflare's Turnstile docs on the appearance and execution options used; is the token still required and checked by the Worker exactly as before; what does a user see when the check fails, expires or needs a click; can the form be submitted before the token exists and what happens then?
   - The live view: the run panel, phases, counts, the result panel, Copy link, Try again. Use the recorded stream the new spec 11 uses; also feed it an error event, a restart event ("Researching again"), a 409, a 429, a 503 and a dropped stream. The messages docs/demo.md quotes must still appear word for word.
   - The guide page: "On this page" links, the per-stage step panels and their counts (do the counts equal the steps in the data for Gmail's two tracks?), Copy as Markdown and Copy agent brief output unchanged byte for byte against main, print styles.
2. Accessibility: keyboard only through both journeys (order, visible focus, no trap, the sticky column and the sticky table column do not cover the focused element), landmarks and headings, the live region announcements during a run (not too chatty, not silent), contrast AA for every new colour pair (compute it), forced-colors, 200 percent zoom and 320 px width, prefers-reduced-motion (nothing moves except what the pull request says), tap targets.
3. Truth: no string added that claims something the data does not hold; evidence levels, badges and verdict labels unchanged; the counts shown in the run panel equal the events.
4. Tests: npm ci, npm test, typecheck, build, secret scan; the browser suite against the local server on this branch and on main (the author reports 56/18/0 and 52/18/0). Was any existing check loosened (the author says spec 2's link check now allows #sec- links; is that the only one)? Break three of the new rules on purpose and see a test fail.
5. Two other pull requests will merge first and touch the same files: #41 (worker/index.ts, web/live/Live.tsx one line, a 60 s browser cache on /api/guides: does the new instant library filter or "opens the guide directly" logic behave with a cached index?) and #39 (web/home/Home.tsx and index.ts: three library groups with heading rows, the badge text "Agent draft, not hand-checked"). Try the merge locally (git merge --no-commit of each branch, then abort) and list the conflicts and what the merged page needs.
6. Visual defects you see in a real browser that the screenshots hide: clipped or truncated text (the /report Pass criteria "Result" column looks cut off at 1280 in the after screenshot), overlap, layout shift when the run finishes, anything at 360.

Post one comment on the pull request (gh pr comment 43 --body-file <file>): blockers, should-fix, nits, each with the smallest fix. Then worker_done with your context percent. Short: no praise.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
