# Fresh-clone test and secret scans, final commit (third pass, 8 December 2026)

Result: **the setup passes; the browser suite on the live site had 1 out-of-date test (2 failures, one per viewport) at e183631, fixed in this pull request, and then passed in full (100 passed, 20 skipped, 0 failed).** From `gh repo clone` to a running site took about 1.3 minutes of commands on this machine (clone 7 s, `npm ci` 46 s, database 19 s, servers about 5 s); about 1.9 minutes if `npm test`, `npm run typecheck` and `npm run build` are run first, as the README lists them. Every command in the README's Setup section ran as written and gave the result it describes, except that I did not make the `WORKER_URL` change it gives for a busy port 5173 (step 10). The secret scans (full git history, 307 commits, and the text of all 71 pull requests) found no secret.

Tester: a worker given the task text, who read `README.md`, `docs/fresh-clone.md` and `docs/e2e.md` for the format and followed the README's Setup as written. Machine: Windows 11, Node v24.22.3, npm 11.19.1, bash. Clone: `gh repo clone GagDrag/oauth-app-readiness` at `e183631` (origin/main, "Fix review items M1, N4, N2 and the space-after-https bug; Limits lines; say who us is on /method and /report"), 437 tracked files, 307 commits, in a new empty folder outside the repo and its worktrees. `.dev.vars` was made as README step 2 says, from `.dev.vars.example`, with Cloudflare's Turnstile test keys, `IP_SALT=testsalt`, a made-up `RUN_SECRET`, `DAILY_SPEND_CAP_USD=10` and both API keys empty. No Anthropic or Composio key, no login, no generation started, no API spend, no remote command. Specs 5, 6 and 7 stayed skipped (no `E2E_LIVE`).

## Log

Seconds are the command's own wall-clock time.

| # | Step (README says) | Command | What happened | Seconds |
|---|---|---|---|---|
| 1 | Clone | `gh repo clone GagDrag/oauth-app-readiness fc-final-2` | 437 files, commit `e183631`, one branch (`main`). | 7 |
| 2 | "Copy `.dev.vars.example` to `.dev.vars`" (Setup 2) | wrote `.dev.vars` with the values above | Worked. | 1 |
| 3 | `npm ci` (Setup 1) | `npm ci` | 160 packages, 0 vulnerabilities. The allowScripts warning for esbuild and workerd, which the README says is harmless. | 46 |
| 4 | `npm test` | same | **44 files, 855 tests, all passed.** The README table said 824 (fixed in this pull request). | 21 |
| 5 | `npm run typecheck` | same | Clean. | 5 |
| 6 | `npm run build` | same | Passes. The same Vite warning as before, now for a 925 kB chunk (over 500 kB); harmless. | 12 |
| 7 | `npx wrangler d1 migrations apply guides_db --local` (Setup 3) | same | Applied `0001` to `0004`, "9 commands executed successfully". It did not ask for a y in this non-interactive shell. | 11 |
| 8 | `npm run load:local` (Setup 3) | same | Ended with `loaded 100 guide(s) locally`. | 8 |
| 9 | `npm run dev:fn` (Setup 4) | same, in the background | Printed `agent function on http://localhost:8788/api/run`. A GET answers `404`, as the README says. | 2 |
| 10 | `npm run dev` (Setup 4) | same, in the background | Vite ready in 5.0 s. Port 5173 was taken by another dev server on this machine, so Vite chose **5174**, the case the README's Setup 4 describes. I did not set `WORKER_URL` and restart `dev:fn` as it says for that case, because that matters only when a guide is started, and I started none. | 5 |
| 11 | "Open the Local address Vite prints", checked with curl on 5174 | `curl` on `/`, `/g/github`, `/method`, `/report`, `/api/guides`, `/api/guides/github`, `/api/status` | All 200 with no secret sent. The four page URLs return the same 580-byte shell (a client-side app). `/api/guides` lists **100** guides (19,238 bytes), `/api/guides/github` is 27,900 bytes, `/api/status` says `generation: "open"`, `runs_left: 20` and the Turnstile test site key. | 5 |
| 12 | The pages in a real browser | a Playwright script (Chromium, 1280 x 720) on `http://localhost:5174` | `/`: title "OAuth app readiness guides", 13 "Hand-checked" rows, 87 "Agent draft" rows, counter "100 of 100 apps", and the line "You can start 20 new guides a day. 20 left today. Library guides are free to open." `/g/github`: "28 of 33 claims confirmed". `/report` has "The bar is my own"; `/method` says "my own eval bar". No console or page errors. This matches README Setup 4 ("100 apps, 13 hand-checked, 87 drafts"). | 9 |
| 13 | `bash scripts/secret-scan.sh` | same | `secret scan: clean (437 tracked files)`. | 1 |
| 14 | `npx playwright install chromium` | same | No output, 4 s: Chromium was already on this machine, so I cannot judge a cold download. | 4 |
| 15 | `npm run e2e` (README: tests the live site) | same | **98 passed, 20 skipped, 2 failed**, 6.3 min (378 s; the history scans below ran at the same time). Both failures are one test, `e2e/1-library.spec.ts:92` ("the line under the title counts the guides GET /api/guides returns, and follows it"), at 360 x 640 and at 1280 x 720. The re-run after the test fix, in the pull request's worktree: 100 passed, 20 skipped, 0 failed, 4.7 min. Details in [docs/e2e.md](e2e.md). | 378 |
| 16 | Re-run the failing test alone, once | `npx playwright test e2e/1-library.spec.ts:92` | **2 failed** again, the same message. | 23 |
| 17 | Clean up | stopped my two dev servers by their own process ids (12668 and 2860; I checked first that their command lines pointed into my clone), then deleted the clone folder | No process of mine left. | n/a |

### The failing test

The test builds the line it expects from the guide list and ends it with "and a real setup attempt on GitHub." The site says "and real setup attempts on GitHub, Google and Slack." (the Home line changed in #67 once Google and Slack had setup attempts; `web/home/index.test.ts` has the new text, `e2e/1-library.spec.ts` line 98 did not). The page is right and the test was stale. This pull request changes that one line of the test (no product code) and the full suite then passed.

## Where the README was wrong, missing or unclear

None of these stopped a step.

1. **README Tests table: 824 unit tests.** The run gave 855 in 44 files. Fixed in this pull request.
2. **README Setup 2 does not name `IP_RUNS_PER_DAY`, `RUN_FN_URL` or `WORKER_URL`**, which `.dev.vars.example` lists. Left as the example has them (the example fills in `RUN_FN_URL` and `WORKER_URL`; `IP_RUNS_PER_DAY` empty means 20), everything worked.
3. **The earlier note about `dist/` holding the test keys no longer applies.** After `npm run build`, `dist/oauth_app_readiness/` has `index.js`, `index.js.map` and `wrangler.json`, and no `.dev.vars`.
4. **The first pass's and second pass's other notes** (no `engines` in `package.json`; `dev:fn` answering 404 without the header) are now in the README's Setup and held true.

## Secret scan of the full history

- **Tool.** gitleaks is not installed on this machine. I ran the repo's own `bash scripts/secret-scan.sh --history` (clean, 307 commits) and the same working-tree scan (clean, 437 tracked files). Then, as in the second pass, `git log --all -p` through a throwaway `awk` matcher kept in my scratchpad, not in the repo (awk prints only the commit, file and pattern name, never the value; added lines and commit messages both scanned). Patterns: the scanner's 9, plus `sk-proj-`, `BEGIN RSA`, `BEGIN PRIVATE KEY`, `client_secret` followed by 16 or more characters, `0x4AAAAAA` and anything after it, `ak_` followed by 8 or more characters, a Vercel token shape, `COMPOSIO_API_KEY=` or `ANTHROPIC_API_KEY=` followed by a value, a general `KEY/SECRET/TOKEN/PASSWORD = 24 or more characters` rule, `Bearer` followed by 20 or more characters, a JWT shape (`eyJ...`), Cloudflare's public Turnstile test secret, and the bare prefixes `sk-ant-`, `sk-proj-`, `AKIA`, `ghp_`, `gho_`, `github_pat_`, `xoxb-`, `xoxp-`. A separate `git grep` over every commit for `IP_SALT=` and `RUN_SECRET=` followed by a value.
- **Commits scanned.** **307**, in a fresh clone of origin: every commit reachable from origin, which now has **only `main`** (`git for-each-ref` shows `main`, `origin/main` and `origin/HEAD`, all at `e183631`; no tags). On 8 December the master deleted 14 remote branches, leaving `main` only. From the record taken just before: 12 of them had 0 commits that were not on `main` (11 merged pull-request branches and `night-base`); `t01-ui-evidence` had 1 commit not on `main` (screenshots for pull request #5, no pull request of its own) and `GagDrag/t26-citations-reliability` had 7 (closed pull request #30). Both of those two were among the 5 branches the 7 December scan covered (second pass, below), but today's scan covers `main` only, so the 8 commits that were only on them were last scanned on 7 December; I did not check whether either branch got a commit after that scan. The awk scan saw 307 commits and `secret-scan.sh --history` counted 307.
- **Result: no secret in the history.** 43 raw hits (commit, file, pattern), all explained:
  - Cloudflare's public always-pass Turnstile **test** secret (the 35-character `1x0000...AA` value the README itself prints): README.md in `a4fe2ca`, `0bed7ff`, `2c60f6d` and `63f6ced`, docs/fresh-clone.md in `ed660ab`, and `worker/turnstile.ts` and its test in `5a7cdd3`. The general `KEY/SECRET/...=24+` rule fired on the same README and `worker/turnstile.ts` lines, and on `worker-configuration.d.ts` in `08c6480`, which holds the public site key.
  - The public Turnstile **site** key (24 characters, the value `/api/status` returns) and the 9-character prefix `0x4AAAAAA` as text: `wrangler.jsonc` in `84fa0d1` and `08c6480`, `worker-configuration.d.ts` in `08c6480`, and the two docs below. Every `0x4AAAAAA` string in all 307 commits is one of those two values. No Turnstile secret was ever committed.
  - `data/batch/guides/sentry.json` and `data/batch/guides/plaid_mcp.json`, commit `e7ae845`: guide text with placeholders after `client_secret` (`YOUR_P...`, `your-c...`, `XXXX-X...`) and algorithm names.
  - The bare prefixes (`sk-ant-`, `AKIA`, `ghp_`, `gho_`, `github_pat_`, `xoxb-`, `xoxp-`, `BEGIN RSA`, `BEGIN PRIVATE KEY`, `0x4AAAAAA`) as pattern text in the second-pass record, `docs/fresh-clone.md` in `5fd7f77`, which also holds `ANTHROPIC_API_KEY=` and `COMPOSIO_API_KEY=` followed by words, not a value; the same list in a worker brief, `docs/agents/specs/bx-final-checks.md` in `952c8fc`; and `scripts/secret-scan.sh` in `4adbfcd`.
  - `IP_SALT=testsalt` (the test value, in the second-pass record) and `RUN_SECRET=undefined` (a unit test, `worker/routes.test.ts`). Nothing at all for `sk-proj-`, a real `sk-ant-` key, `ghp_`, `gho_`, `xoxb-`, `xoxp-`, Composio `ak_` keys, Vercel tokens, Bearer tokens, JWTs, or a value after `ANTHROPIC_API_KEY=` or `COMPOSIO_API_KEY=`.
- **Env and secret file names.** The only file ever added with `env`, `dev.vars`, `secret`, `credential`, `.pem` or `.key` in its name is `.dev.vars.example`, plus `scripts/secret-scan.sh`. No `.env` or `.dev.vars` was ever committed.
- **Authors.** 238 commits by `GagDrag` and 69 by `Ojas Joshi` (committer `GitHub`, made on the GitHub web page). Nobody else.
- **Co-author and "Generated with" lines.** 0 commits have `Co-Authored-By` or `Generated with` in the message.
- **Not checked.** Issues, commit comments, and GitHub's hidden `refs/pull/*` of deleted branches. The scan reads text, so a secret split across lines or encoded would not match.

## Secret scan of the text on GitHub

- **Scope.** All 71 pull requests, #1 to #71: 70 merged, #30 closed without a merge, none open. Fields: title, description, every comment (89, all issue comments, which is where GitHub puts a pull request's conversation), every review (0) and every review comment (0), read with `gh api --paginate`. Same patterns as above, plus `IP_SALT=` and `RUN_SECRET=` followed by a value, a 32+ character hex run, a 40+ character run of letters and digits (anything key-shaped), and any mention of `.dev.vars`. Matches are listed by pull request number, field and pattern only.
- **Result: no secret.** No `sk-ant-`, GitHub or Slack token, AWS key, Google key, private key block, Composio `ak_` key, Vercel token, Bearer token, JWT, `ANTHROPIC_API_KEY` or `COMPOSIO_API_KEY` value, `IP_SALT` or `RUN_SECRET` value, or Turnstile secret of ours.
- **Explained matches.** Cloudflare's public Turnstile test secret: #8 (description and 2 comments) and #38 (description), and the general key rule on #8's description. Pattern names as text, no values: #61 description (`BEGIN RSA`, `ghp_`, `xoxb-`). `client_secret` followed by a list of field names, not a value: #6 (comment 7463043152). A 40-character hex run that is a commit id inside a blob URL: #5 description. Runs of 40 or more characters that are URLs or file paths: #1, #2, #3, #4, #5, #6, #18, #43, #46, #50, #52, #55 and #58, mostly in descriptions and comments. `.dev.vars` mentioned in words, with no contents: in 13 descriptions and 10 comments, in #1, #7, #8, #21, #22, #32, #37, #38, #40, #46, #47, #49, #52, #56, #61, #64, #69 and #70.
- **Email addresses found.** Providers' public contact addresses quoted from their docs, in #18 and #70 (`integrations@linear.app`, `apps@pagerduty.com`, `api@xero.com`, `marketplace.security@zoom.us`, `integration.testers@zoom.us`, `developer-support@ebay.com`, `partner-support@greenhouse.io`, `integrations-platform@sentry.io`, `partnership-platform@sentry.io`, `gmail-api-push@system.gserviceaccount.com`, `noreply@github.com`); a made-up address in a test string, #4 (`slack.com@evil.example`); and the owner's own GitHub address, the one on every commit, in #61 (description) and #70 (a comment). No other personal address.
- **Machine paths found** (folders on the builder's machine, under `C:/Users/<name>/`): #1 description (the worktree folder, `.../Code - Orca Workspaces/...`), #6 description (a scratchpad folder for screenshots), #8 description (the repo folder), #70 comment (the first fresh-clone test folder). #70 also has the placeholder `/Users/username/`. The other `/home/...` matches are the repo's own `web/home/` folder, not a machine path. Nothing changed.

---

# Second pass, 7 December 2026 (at 74b3e02)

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
- **Commits scanned.** 280 at the time, in a fresh clone of origin: every commit reachable from the 5 branches origin had then (`main`, `night-base`, `t01-ui-evidence`, `t13-setup-attempts`, `GagDrag/t26-citations-reliability`). No tags. Origin has only `main` now (14 branches were deleted on 8 December, see the third pass above), and the scan at the final commit covers 307 commits on `main` alone (third pass, above).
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