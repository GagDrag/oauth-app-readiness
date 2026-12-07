# Fresh-clone test (T22, first pass)

Result: **PASS**. From `gh repo clone` to a running site took about 2.2 minutes on this machine, counting the time I spent reading the README (the commands themselves took about 1.5 minutes).

Tester: a worker who read only `docs/tickets/T22-fresh-clone.md` and `README.md` before the test. Machine: Windows 11, Node v24.22.3, npm 11.19.1, bash. Clone: `gh repo clone GagDrag/oauth-app-readiness` at `5133a56` (main), in a new empty folder outside every worktree. No Anthropic key, no Cloudflare or Vercel login, no generation started, no API spend.

Pages were checked with a real browser (Playwright, Chromium, 1280 x 720, from the repo's own install), not curl alone. I read the code only after the success checks were done, to explain one behaviour (step 9).

## Log

Minutes are wall-clock from the start of the test (the clone started at about 0.2).

| # | Step (README says) | Command | What happened | Minutes at end |
|---|---|---|---|---|
| 1 | Clone | `gh repo clone GagDrag/oauth-app-readiness C:/Users/Eronix/t22-test-clone` | Cloned in about 10 s. | 0.3 |
| 2 | "Copy `.dev.vars.example` to `.dev.vars`, fill it in" | wrote `.dev.vars` with my own values | The example file lists 9 keys and says which process reads which. I used Cloudflare's public Turnstile test keys (site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`), a made-up `IP_SALT` and `RUN_SECRET`, `DAILY_SPEND_CAP_USD=10`, and left `ANTHROPIC_API_KEY` and `COMPOSIO_API_KEY` empty. Nothing in the README says which keys are required. | 0.5 |
| 3 | `npm ci` | `npm ci` | 160 packages in 46 s, 0 vulnerabilities. Warning: `2 packages have install scripts not yet covered by allowScripts` (esbuild, workerd). Nothing broke because of it. | 1.2 |
| 4 | `npm test` | `npm test` | 38 files, 415 tests, all passed, 10 s. | 1.4 |
| 5 | `npx wrangler d1 migrations apply guides_db --local` | same | Applied `0001_init.sql` and `0002_guides_json_nullable.sql` in 7 s. It prints "About to apply 2 migration(s) ... continue?" and, in a non-interactive shell, answers yes by itself. In a normal terminal it will wait for a y. | 1.5 |
| 6 | `npm run load:local` | same | Ended with `loaded 13 guide(s) locally`, 7 s. | 1.6 |
| 7 | `npm run dev:fn` | same, in the background | Prints `agent function on http://localhost:8788/api/run`. Listens with no API key set. | 2.1 |
| 8 | `npm run dev` | same, in the background | Vite ready in 3.6 s on `http://localhost:5173/`. Prints "Using secrets defined in .dev.vars". | 2.2 |
| 9 | What `dev:fn` does without an API key | `curl -X POST http://localhost:8788/api/run -d '{"app":"x"}'` and a GET | Starts and stays up. Any GET, and any POST without the shared-secret header, gets `404 Not found.` (`fn/handler.ts` line 29: not a POST, no secret set, no worker URL set, or a wrong secret header all give 404). It only reads `ANTHROPIC_API_KEY` when a run reaches the agent, so a missing key does not stop it starting. I did not send an authorised POST, because that would start a generation. | 2.5 |
| 10 | Library and pages in a browser | Playwright script (`goto`, read text, screenshot) | See "Browser results" below. All pages loaded with no console or page errors. | 3.0 |
| 11 | `npm run typecheck` | same | Clean, 5 s. | 2.5 |
| 12 | `bash scripts/secret-scan.sh` | same | `secret scan: clean (341 tracked files)`, 1 s. | 2.5 |
| 13 | `npx playwright install chromium` | same | No output and 3 s: the browser was already on this machine, so I cannot judge a cold download. | 2.5 |
| 14 | `npm run e2e` | same | 52 passed, 18 skipped, 0 failed, 1.8 min. The skipped ones are specs 5, 6, 7 (need `E2E_LIVE=1`) and the 360 px specs on the desktop project. It did not submit the generate form. | 5.6 |
| 15 | Clean up | stopped the two dev servers (my own PIDs 12488 and 29248, checked first), then deleted the clone folder | No process of mine left. | n/a |

### Browser results (`npm run dev`, Chromium)

- `/`: 200, title "OAuth app readiness guides". The library table has exactly 13 "Hand-checked" rows: Atlassian (Jira and Confluence), GitHub, Gmail (Google), HubSpot, Instagram and Facebook Login (Meta), Linear, LinkedIn, Notion, Shopify, Slack, X (Twitter), Xero, Zoom. Under them are 87 more rows with "Generate on demand", and the counter reads "100 of 100 apps". The local library has no Asana or Discord guide.
- `/g/github`: 200. The verdict card shows "Self-serve with no GitHub review...", the track switch (OAuth App, GitHub App), the three stages (Your own account: Minutes; Limited outside use: No such stage; Unlimited use: Minutes), the cost line "No fee to reach unlimited use", the "Composio: Managed app, no known caveat" block, and the buttons Copy as Markdown, Copy agent brief, Print. Header says "30 of 36 claims confirmed", the same as the README's per-guide numbers.
- `/method`: 200. `/report`: 200, shows "Fail (stopped by the spend cap after 12 of 13 apps)".
- All 13 `/g/<slug>` links in the library exist (jira, github, gmail, hubspot, instagram, linear, linkedin, notion, shopify, slack, twitter, xero, zoom); e2e spec 2 opened every one of them.

## Where the README was wrong, missing or unclear

Most important first, each with the fix I would make.

1. **The Dev section lists the steps in the wrong order.** The two `npm run dev:fn` and `npm run dev` commands come first; `npm ci` and the database setup come after them, under "The local database needs its tables and the guides once". A reader who runs the first block fails. Fix: one numbered list: 1. `npm ci`; 2. `cp .dev.vars.example .dev.vars` and fill it in; 3. `npx wrangler d1 migrations apply guides_db --local` (answer `y` if it asks) then `npm run load:local`; 4. start `npm run dev:fn` and `npm run dev` in two terminals.
2. **No word on what goes in `.dev.vars`.** README says "fill it in" but not which keys are needed to just browse. Fix: add "To browse the site you need no Anthropic or Composio key. Leave `ANTHROPIC_API_KEY` and `COMPOSIO_API_KEY` empty. Use Cloudflare's public test keys `1x00000000000000000000AA` (site key) and `1x0000000000000000000000000000000AA` (secret) for Turnstile, any text for `IP_SALT`, any long random string for `RUN_SECRET`, and `10` for `DAILY_SPEND_CAP_USD`. A key is only needed to start a live generation."
3. **No prerequisites.** README never says which Node version or that no Cloudflare or Vercel account is needed for local use (it says the second only for the function). I used Node 24.22.3 and npm 11.19.1 and everything worked; I did not test an older one. Fix: add "Needs Node and npm (tested with Node 24). No Cloudflare, Vercel or Anthropic account is needed to run it locally." If `package.json` has an `engines` field, quote it.
4. **No address and no "what you should see".** README never says to open `http://localhost:5173`, nor what a correct local site shows. The local library has 100 rows (13 hand-checked plus 87 "Generate on demand"), not the 13 plus 2 generated guides the top of the README describes for the live site, and the generate form cannot finish without an Anthropic key. Fix: after the start commands add "Open http://localhost:5173. You should see 13 hand-checked guides, then 87 apps marked Generate on demand. The Asana and Discord guides exist only on the live site. Starting a generation needs `ANTHROPIC_API_KEY` and costs about 0.20 USD."
5. **`dev:fn` without a key is not described.** README says it "runs the agent function locally" but not that it starts fine with no key and answers 404 to every request that lacks the `RUN_SECRET` header. A reader who opens `http://localhost:8788/api/run` in a browser sees "Not found." and may think it is broken. Fix: add "With no API key it still starts. It answers 404 to anything that is not a POST with the right secret header; that is on purpose. It is only used by `npm run dev`."
6. **The e2e count is out of date and the target is unclear.** README says "51 passed, 17 skipped, 0 failed" (68 tests); the repo now runs 70 tests: 52 passed, 18 skipped, 0 failed, taking 1.8 minutes. It also says the tests run "against the live site" but not that they need no local server, no key and no `.dev.vars`, nor how to point them at `localhost` if that is possible. Fix: update the numbers (or drop them until the final test table, which the README already says is not done) and add "No local server or key needed. It never submits the generate form."
7. **`npm ci` prints an install-scripts warning** (esbuild and workerd "not yet covered by allowScripts"). It did no harm. Fix: one line "Ignore the allowScripts warning from npm" or fix the allowlist in `package.json`.
8. **README gives no API route list, so a curl-only check has nothing to follow.** I checked pages with a browser instead, and found `/api/guides` and `/api/guides/github` by guessing (both work: the list and the full guide JSON). Fix: not needed for a browser user; if you want curl checks to be possible, list the read-only routes in the Dev section.
9. **Small:** (a) The Quick start line in "Where it stands" says `npm ci && npm test` and then points to Dev; with fix 1 it can say "full steps in Dev". (b) README does not tell you how to stop the servers; `Ctrl+C` in each terminal is enough, but when I started them from a script, stopping the script's task left both Node processes listening until I killed their PIDs.

## Total

**PASS.** `npm ci`, `npm test` (415 tests), `npm run typecheck`, the secret scan, the local database load (13 guides), `npm run dev` (site on port 5173), the library with 13 hand-checked guides, `/g/github` with its verdict card, `/method`, `/report`, and `npm run e2e` (52 passed, 0 failed) all worked from the README alone, apart from the ordering and gaps above.

Clone to a running site: **2.2 minutes** (46 s of that is `npm ci`).
