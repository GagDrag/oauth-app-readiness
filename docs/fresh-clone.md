# Fresh-clone test, final commit (second pass, 7 December 2026)

Result: **PASS**. From `git clone` to a running site took about 1.5 minutes of commands on this machine (clone 31 s, `npm ci` 36 s, database 15 s, servers about 5 s), not counting the time spent reading the README. Every command in the README's Setup section ran as written and gave the result it describes. The full browser suite passed twice, against the live site and against the local site. The README has 8 smaller notes (below), none of which stopped a step.

Tester: a worker given only the task text, `README.md` and `docs/fresh-clone.md` (the first pass). Machine: Windows 11, Node v24.22.3, npm 11.19.1, bash. Clone: `git clone https://github.com/GagDrag/oauth-app-readiness.git` at `74b3e02` (origin/main, "Merge PR #60: README final pass 1"), in a new empty folder outside the repo and its worktrees. I copied no file from another checkout: `.dev.vars` was made from `.dev.vars.example` as README step 2 says. No Anthropic or Composio key, no login, no generation started, no API spend, no remote command.

## Log

Seconds are the command's own wall-clock time.

| # | Step (README says) | Command | What happened | Seconds |
|---|---|---|---|---|
| 1 | Clone | `git clone https://github.com/GagDrag/oauth-app-readiness.git` | 527 files, commit `74b3e02`. | 31 |
| 2 | "Copy `.dev.vars.example` to `.dev.vars`" (Setup 2) | `cp .dev.vars.example .dev.vars`, then filled in as README says: Cloudflare's Turnstile test keys, `IP_SALT=testsalt`, a made-up `RUN_SECRET`, `DAILY_SPEND_CAP_USD=10`, both API keys left empty | Worked. README does not name `DAILY_SPEND_CAP_USD` or `COMPOSIO_API_KEY`; I set the first to 10 and left the second empty (see finding 6). | 1 |
| 3 | `npm ci` (Setup 1) | `npm ci` | 160 packages, 0 vulnerabilities. Same `allowScripts` warning for esbuild and workerd as in the first pass; nothing broke. | 36 |
| 4 | `npm test` | `npm test` | 43 files, 785 tests, all passed. Matches the README table. | 14 |
| 5 | `npm run typecheck` | same | Clean. | 4 |
| 6 | `npm run build` (in the README's test table) | same | Passes. Prints a Vite warning that one chunk is 908 kB (over 500 kB); harmless. | 8 |
| 7 | `npx wrangler d1 migrations apply guides_db --local` (Setup 3) | same | Applied `0001` to `0004`, "9 commands executed successfully". It did not ask for a y in this non-interactive shell; in a normal terminal wrangler will ask once. | 9 |
| 8 | `npm run load:local` (Setup 3) | same | Ended with `loaded 100 guide(s) locally`. | 6 |
| 9 | `npm run dev:fn` (Setup 4) | same, in the background | Printed `agent function on http://localhost:8788/api/run` with `ANTHROPIC_API_KEY` empty. A GET answers `404` (10 bytes), as in the first pass. | 2 |
| 10 | `npm run dev` (Setup 4) | same, in the background | Vite ready in 4.7 s. Port 5173 was already taken by another dev server on this machine, so Vite chose **5174** (finding 1). | 5 |
| 11 | "Open http://localhost:5173", checked with curl on the port Vite chose (5174) | `curl` on `/`, `/g/github`, `/method`, `/report`, `/api/guides`, `/api/guides/github`, `/api/status` | All 200 with no secret sent. The four page URLs return the same 580-byte HTML shell (the site is a client-side app), so curl proves the server, not the page. `/api/guides` lists **100** guides (19 KB), `/api/guides/github` returns the guide (28 KB), `/api/status` returns `generation: "open"` and the Turnstile test site key. My first curl run hit port 5173 by mistake, which was the other checkout's server; I threw those results away and redid them on 5174. | 5 |
| 12 | The pages in a real browser | a Playwright script (Chromium, 1280 x 720) on `http://localhost:5174` | `/`: title "OAuth app readiness guides", 13 "Hand-checked" rows, 87 "Agent draft" rows, counter "100 of 100 apps". `/g/github`: "Hand-checked, 28 of 33 claims confirmed", the verdict card text. No console or page errors. | 6 |
| 13 | `bash scripts/secret-scan.sh` | same | `secret scan: clean (527 tracked files)`. | 1 |
| 14 | `npx playwright install chromium` | same | No output, 3 s: Chromium was already on this machine, so I cannot judge a cold download. | 3 |
| 15 | `npm run e2e` (as README says; the README table calls it the "deployed site" suite) | same | **86 passed, 20 skipped, 0 failed**, 5.3 min. It ran against the live site, the default of `playwright.config.ts`. Same counts as the README table. The 20 skipped are the same ones as before (specs 5, 6, 7 need `E2E_LIVE=1`; one-viewport specs skip in the other project). It does not submit the generate form. A secret scan of the history ran on this machine at the same time, so the time is a little high. | 318 |
| 16 | Same suite against the local site | `BASE_URL=http://localhost:5174 npm run e2e` (from `docs/e2e.md`; not in the README) | **86 passed, 20 skipped, 0 failed**, 8.9 min. The local dev server is slower than the live site. | 537 |
| 17 | Clean up | stopped my two dev servers by their own process ids (10980 and 8040, checked first that their command lines pointed into my clone), left the other checkout's server on 5173 alone, deleted the clone folder | No process of mine left. | n/a |

## Where the README was wrong, missing or unclear

None of these stopped a step. Most important first. The first pass's ordering, `.dev.vars` keys, prerequisites and e2e-count findings are fixed in the README.

1. **The address.** Setup 4 says "Open http://localhost:5173." Vite moves to the next free port when 5173 is taken, as it did here; the link then opens whatever owns 5173 (another app, in my case) and I curled the wrong server first. `.dev.vars.example` also hard-codes `WORKER_URL=http://localhost:5173` (read by `dev:fn`). Fix: "Open the Local address Vite prints. If it is not 5173, set `WORKER_URL` in `.dev.vars` to it."
2. **No "what you should see".** The local site has 100 apps: 13 hand-checked guides and 87 agent drafts ("100 of 100 apps"). The top of the README says "The library has 101 apps: 13 hand-checked guides and 88 agent drafts", because the live site also holds the one guide from a live run. A stranger who counts will find one app fewer. Fix: one line in Setup 4: "Locally you see 100 apps: 13 hand-checked and 87 agent drafts."
3. **The e2e target.** Setup says "`npx playwright install chromium` then `npm run e2e` (docs/e2e.md)". It does not say this tests the **live site** (it needs the internet and loads the deployed pages) or that `BASE_URL=http://localhost:5174 npm run e2e` points it at the local site. Only the table further down says "deployed site". Fix: add "`npm run e2e` tests the live site; add `BASE_URL=<your local address>` to test the local one."
4. **`dev:fn` without a key.** Unchanged from the first pass: README does not say that `dev:fn` starts fine with no key and answers 404 to every request without the `RUN_SECRET` header (a browser pointed at 8788 shows "Not found.").
5. **`npm ci` warning.** Unchanged: "2 packages have install scripts not yet covered by allowScripts" (esbuild, workerd). Harmless, but a stranger may wonder. Fix: one line in README, or approve the two packages with `npm install-scripts approve`.
6. **Which keys are needed.** Setup 2 names the Turnstile, `IP_SALT`, `RUN_SECRET` and `ANTHROPIC_API_KEY` keys but not `DAILY_SPEND_CAP_USD` or `COMPOSIO_API_KEY`, which `.dev.vars.example` also lists. I set the first to 10 and left the second empty; everything worked. I did not test the first one empty.
7. **Node.** "Node 22.12 or later" is not checked by anything (`package.json` has no `engines`), and I only ran Node 24.22.3.
8. **Build output (observation, not a README fault).** `npm run build` copies `.dev.vars` to `dist/oauth_app_readiness/.dev.vars`, so a built folder holds the test keys. `dist/` is ignored by git (`git status` stayed clean after every step), so it cannot be committed by accident. I did not run a deploy, so I did not check whether `npm run deploy` uploads that file.

## Secret scan of the full history

- **Tool.** gitleaks is not installed on this machine, so I did not use it. I ran the repo's own `scripts/secret-scan.sh` on the working tree (clean, 527 tracked files) and `bash scripts/secret-scan.sh --history` (clean, 283 commits in my worktree's repository, which also holds branches that were never pushed). Then I ran `git log --all -p` through a throwaway `awk` matcher in the scratchpad (not added to the repo; awk instead of grep so a hit prints the commit, file and first 6 characters only, never the value). It used the scanner's 9 patterns plus: `sk-proj-`, `BEGIN RSA`, `BEGIN PRIVATE KEY`, `client_secret` followed by 16 or more characters, `0x4AAAAAA` and anything after it, `ak_` followed by 8 or more characters, Vercel token shapes, `COMPOSIO_API_KEY=` and `ANTHROPIC_API_KEY=` followed by a value, a general `KEY/SECRET/TOKEN/PASSWORD = 24 or more characters` rule, and the bare prefixes `sk-ant-`, `sk-proj-`, `AKIA`, `ghp_`, `gho_`, `github_pat_`, `xoxb-`, `xoxp-`.
- **Commits scanned.** 280, in a fresh clone of origin: every commit reachable from the 5 branches on origin (`main`, `night-base`, `t01-ui-evidence`, `t13-setup-attempts`, `GagDrag/t26-citations-reliability`). No tags.
- **Result: no secret in the history.** The scan gave 14 raw hits, all explained:
  - Cloudflare's public always-pass Turnstile **test** secret (`1x0000...`, the 35-character value the README itself prints): README.md in commits `0c0c322`, `0bed7ff`, `2c60f6d`, `63f6ced`, and `worker/turnstile.ts` in `5a7cdd3`.
  - The public Turnstile **site** key `0x4AAAAAAGjQ7P09v4PCtU66`: the only `0x4AAAAAA` value anywhere in the history (`wrangler.jsonc` and `worker-configuration.d.ts`, commit `08c6480`). No Turnstile secret was ever committed.
  - `data/batch/guides/sentry.json`, commit `e7ae845`: guide text with the placeholder `your-c...` after `client_secret`.
  - The prefixes `sk-ant-`, `AKIA`, `github_pat_` as pattern text inside `scripts/secret-scan.sh` (commits `f5bfc78`, `4adbfcd`).
  - Nothing at all for `sk-proj-`, `ghp_`, `gho_`, `xoxb-`, `xoxp-`, `BEGIN RSA`, `BEGIN PRIVATE KEY`, Composio `ak_` keys, Vercel tokens, or a value after `ANTHROPIC_API_KEY=` or `COMPOSIO_API_KEY=`.
- **Env files.** The only file ever added with `env` or `dev.vars` in its name is `.dev.vars.example` (3 changes in all). No `.env` or `.dev.vars` was ever committed.
- **Authors.** `git log --all --format="%an <%ae>"`: 222 commits by `GagDrag <ojassuniljoshi@gmail.com>` and 58 by `Ojas Joshi <ojassuniljoshi@gmail.com>`. Nobody else. Committers: 222 `GagDrag` and 58 `GitHub <noreply@github.com>` (the 58 were made on the GitHub web page, 57 of them merges, and their author is Ojas Joshi).
- **Co-author and "Generated with" lines.** 0 matches for `Co-Authored-By` or `Generated with` in any commit message. The 60 pull requests (59 merged, 1 closed, all by GagDrag) were searched for the same phrases in title and body: one match, #27, which says "regenerated with `wrangler types`" and is not a trailer. The owner is the only contributor.
- **Not checked.** Pull-request comments and review text, issues, and commits that exist only in GitHub's hidden `refs/pull/*` of deleted branches. The scan reads text, so a secret split across lines or encoded would not match.

---

# First pass (T22, earlier on 7 December 2026)

Result: **PASS**. From `gh repo clone` to a running site took about 2.2 minutes on this machine, counting the time I spent reading the README (the commands themselves took about 1.5 minutes).

Tester: a worker who read only its ticket (T22, since removed from the repo; the agent briefs and tickets are kept out of the repo for length and are available on request) and `README.md` before the test. Machine: Windows 11, Node v24.22.3, npm 11.19.1, bash. Clone: `gh repo clone GagDrag/oauth-app-readiness` at `5133a56` (main), in a new empty folder outside every worktree. No Anthropic key, no Cloudflare or Vercel login, no generation started, no API spend.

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