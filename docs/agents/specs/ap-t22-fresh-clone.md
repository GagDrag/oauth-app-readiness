# T22 fresh-clone test (first pass)

You are a tester for the repo GagDrag/oauth-app-readiness. Your ticket is docs/tickets/T22-fresh-clone.md on main: read that ticket and then README.md only. Do not read docs/spec.md, the other tickets or the code until you have finished; the point is to prove the README alone is enough. (This overrides the ticket's ground rule about reading the spec first.)

What to do:
1. Clone the repo (gh repo clone GagDrag/oauth-app-readiness) into a new empty folder outside your worktree and outside the main checkout. Work there for the test.
2. Follow the README step by step, exactly as written. Where it asks for .dev.vars values, use your own: Cloudflare's public Turnstile test keys, made-up values for the salts and shared secret, and NO Anthropic key. Never copy a .dev.vars from another checkout or worktree on this machine, and never read one. No API spend: do not start a generation.
3. Success means: npm ci and npm test pass, the local database loads, npm run dev serves the site, the library lists the 13 hand-checked guides, /g/github renders with its verdict card, /method and /report load. Check the pages with a real browser (Playwright is in the repo) or with curl plus the API, and say which you used. Also run npm run dev:fn and say what it does without an API key.
4. Run the README's test commands (npm test, npm run typecheck, the secret scan; npx playwright install chromium and npm run e2e only if they need no secret: e2e runs against the live site and must not submit the generate form).
5. Log every step in docs/fresh-clone.md on a branch t22-fresh-clone in your worktree (not in the test clone): command, what happened, minutes, and every place the README was wrong, missing or unclear, with the exact fix you would make. End with one pass or fail line and the total minutes from clone to a running site.
6. Open a pull request with only docs/fresh-clone.md. Do not edit README.md or code. Delete the test clone folder you created when done (only that folder).

Report with worker_done: pass or fail, total minutes, and the list of README fixes, most important first.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
