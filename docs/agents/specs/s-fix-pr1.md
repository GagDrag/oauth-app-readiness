# Fix pull request #1 after review

You are a builder in the worktree of the branch t00-walking-skeleton of the repo GagDrag/oauth-app-readiness. Pull request #1 (the T00 walking skeleton) was reviewed. Read the review comment (gh pr view 1 --json comments --jq ".comments[-1].body") and apply the master's rulings below. Push to the same branch. Do not open a new PR and do not merge.

Rulings, by finding number in the review:
1. Not yours: the master measures Worker CPU. Leave worker/measure.ts and scripts/measure-call.ts as they are (finding 8 is accepted until the route is removed).
2. Add migrations/0002 that makes guides.json nullable (SQLite needs a table rebuild: create the new table, copy the rows, drop the old one, rename). 0001 is already applied to the remote database, so do not edit 0001. Apply 0002 locally and confirm load:local and the API routes still work.
3. Fix the javascript: URL test so it fails when the URL rule is removed. Then re-check the other rule tests the same way. Also: a seed-guide builder reported that a rule test in shared/guide.test.ts mutates listing[1].sources[0] of the live GitHub seed, so editing the seed can make a test pass for the wrong reason. Make the rule tests build on a small fixture guide defined in the test file, not on data/guides/github.json (data/data.test.ts already validates the seeds).
4. Add allowed_callers: ["direct"] for both web tools to RESEARCH in agent/config.ts, with a one-line comment that says why (0 of 155 claim lines cited without it). The master edits the spec.
5. web/guide/GuidePage.tsx: "no guide yet" only on a 404; any other failure shows the "could not load" text.
6. web/guide/GuideView.tsx: stage labels from the glossary: "Your own account", "Limited outside use", "Unlimited use".
7. docs/measurements/t00.md: correct the numbers as the review says (95 to 100 percent; 46.4 s; say "estimated from Node runs, not measured in a Worker or a browser" wherever it says "on screen"). The owner raised the spike to 3 apps x 2 models with a cap of 4 US dollars on 2026-12-06 (docs/tickets/T00 on main has it), so say that in one line; the spend is accepted.
8. Keep COMPOSIO_API_KEY in .dev.vars.example, the cf-typegen script, traces and upload_source_maps.
9. shared/composio.ts: no_app only when the toolkit has DCR_OAUTH; otherwise own_app_needed. Add the test case.
10. Add a comment at claimsOf in shared/guide.ts and at INDEX_SQL in worker/index.ts, each pointing at the other, saying they must count the same claims.
11. Use the index for React keys in GuideView. In scripts/load-guides.ts, fail with a clear message if one statement is larger than 100 KB (the D1 limit).

Rules: tests first for 3 and 9. Before pushing: npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh. No Co-Authored-By or "Generated with" lines. No remote commands (deploy, remote D1, secrets): those are the master's. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. Write files with your file tools, not heredocs.

Report with worker_done: the commit hash, the test summary, one line per finding saying what you did, and the exact remote commands the master must run after merging (migration 0002, load, deploy), with the directory.
