# URGENT: the library index reads the whole database on every load

You are the builder for an urgent fix in the repo GagDrag/oauth-app-readiness, on a new worktree from main. Speed matters: the free D1 daily limit (5 million rows read) is almost used up today, and when it is hit every query fails until 05:30 IST tomorrow. Small, tested, one pull request, do not merge; report with worker_done as soon as it is pushed.

## What is wrong

worker/index-sql.ts INDEX_SQL (the "WITH claims AS ... json_tree(g.json, '$.body')" query behind GET /api/guides, the home page and library) walks every guide's whole JSON on every load: about 20,000 rows read per load with 15 guides, 3.64 million of today's 3.94 million rows. With 100 guides it would cost about seven times more. Reading one guide is fine (1 row).

Do NOT load the live site's home or library page while you work, and run no remote D1 command. Everything runs against the local database (README, Dev section).

## The fix the owner asked for

1. Compute the index fields once, when a guide is saved or loaded, and store them in columns: app, badge, difficulty, composio_status, the confirmed count n, the claim count m, checked_on (and whatever else the index row needs today; read web/home/index.ts GuideRow and the current INDEX_SQL output and keep the API response byte-for-byte the same shape). A migration (migrations/0003_...) adds the columns and backfills them from the stored JSON once.
2. INDEX_SQL becomes a plain column read: rows read per call is about the number of guides.
3. Every write path fills the columns from the same JSON it stores, in the same statement, so they cannot disagree: the settle route (worker/settle.ts; the Worker must not parse the guide in JavaScript, the CPU limit is 10 ms, so compute in SQL from the bound JSON, as the json_valid checks are done today), the reserve and fail statements (what does a row hold while a run is in flight or failed? the index must list exactly what it lists today), and scripts/load-guides.ts (local and remote loads). The counting rule must stay the one in shared/guide.ts line 76 ("Must count the same claims as INDEX_SQL"): keep one definition of it in SQL and reuse it for the backfill and the writes; update that comment.
4. Edge cache for GET /api/guides: the owner asked for the Cache API with a short TTL and a purge on save. FIRST check Cloudflare's current docs (use the context7 tools or the cloudflare skills in your session) on whether the Cache API does anything on a *.workers.dev hostname; our site is on workers.dev with no custom domain. If it is a no-op there, do not ship code that pretends to cache: say so in the pull request with the doc link, and instead send a short Cache-Control (browser cache, about 60 s; check that the home page still shows a guide a moment after a live run settles, and that the e2e tests which generate and then look at the library still hold) and leave a one-line note for when a custom domain exists. If it does work, implement it with a purge in the settle path, and test it.
5. Audit every other SQL statement in worker/ for the same mistake (json_tree, json_each or a scan over guides.json per request: /api/status, the spend sum, lost runs, the report). List each statement with its expected rows read; fix any that scans guide JSON per request.

## Tests first

- worker/index-sql.test.ts already checks the verified share. Add: the new INDEX_SQL returns exactly what the old one returned for the same fixture guides (keep the old query in the test as the oracle), for hand-checked and agent guides, a guide with zero claims, a running row and a failed row.
- After each write path (settle, loader, reserve, fail) the columns equal what the old query computes from the JSON.
- A test that the index query does not touch guides.json: assert on the query text (no json_ function in INDEX_SQL) and, if the local D1 or better-sqlite3 gives a row count or a query plan, on that.
- The migration applied to a database with existing rows backfills them (run 0001 to 0003 in the test, with rows inserted before 0003).
npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh.

## Hand me, in the report

- The exact commands for me to run, in order: the remote migration, any reload, the deploy; and what each does to rows read (the backfill is a one-time scan: estimate it).
- A read-only command I can run after the deploy to see rows read for the index query (for example npx wrangler d1 execute guides_db --remote --json --command "<the new INDEX_SQL>", whose meta shows rows_read; check that this is true locally first), and the wrangler d1 insights command if it exists in the installed Wrangler.
- What you found on the Cache API on workers.dev, with the link.
- Your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
