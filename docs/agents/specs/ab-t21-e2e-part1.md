# T21, first part: browser tests on the deployed site (specs 1 to 4)

You work in the repo GagDrag/oauth-app-readiness on a new branch from main. Your ticket is docs/tickets/T21-e2e-deployed.md: read it, then docs/spec.md sections 7, 8 and 15 and docs/tickets/T01-guide-page.md. Use Context7 for current Playwright docs and load modern-web-guidance:modern-web-guidance for the accessibility checks.

The live site is https://oauth-app-readiness.ojassuniljoshi.workers.dev . It serves 13 hand-checked guides. Live generation is not switched on yet (the API answers 503 not_configured and the home page says so), so tonight you build and run specs 1 to 4 and write specs 5 and 6 so they are skipped unless an environment variable turns them on (E2E_LIVE=1). Do not run 5 and 6, and never redeploy.

Do:
1. Add @playwright/test as the one dev dependency, an e2e script, playwright.config.ts with BASE_URL, and the specs in e2e/. Install the browser Playwright needs. If the install is blocked, write the command into your report and stop there.
2. Spec 1, library: the index lists the 13 hand-checked guides, each Composio status filter narrows the list, and the list of apps not yet generated is shown as such.
3. Spec 2, guide page, for /g/gmail, /g/github and /g/slack at 360 x 640 and 1280 x 720: the whole verdict card is inside the viewport before any scroll (assert the bounding box), there is no sideways scroll, level and verify chips render, every source link is http or https, and a claim that was never checked reads "not checked", never "checking".
4. Spec 3, the two copy buttons: grant clipboard permission, click, read the clipboard. Markdown holds the verdict and the sources; the agent brief holds the Rules block once, a STOP line for every "you" and "wait" step, and no line outside the numbered list that comes from guide text.
5. Spec 4, keyboard only: Tab reaches every button and link in order, each focused element has a visible focus indicator (check the computed outline, and take a screenshot of one), Enter activates the copy buttons and the track switch, and there is no focus trap. Also run in forced-colors mode once.
6. Also check: /report shows "No data" honestly with no number made up; /method loads; an unknown guide shows the not-found message; the home page shows the "not switched on yet" message and no broken widget.
7. Every failure you find on the live site is a finding, not something to fix in web/: list each with the page, the viewport, what you expected and what you saw, and a screenshot. You may touch only e2e/, playwright.config.ts, package.json, package-lock.json, .gitignore (test output folders) and docs/e2e.md.
8. Write docs/e2e.md: how to run, the result table per spec and viewport, the findings, screenshots of the 360 px guide page (commit small PNGs under docs/e2e/), and what specs 5 and 6 still need.
9. Run npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh. Open a pull request against main with the result table in the body. Do not merge. Report with worker_done.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
