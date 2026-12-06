# Review pull request #7

You are a code reviewer for the repo GagDrag/oauth-app-readiness. You are in the worktree of the branch t11-batch-evals. Review pull request #7: tickets T11 (the list of 87 apps for the batch) and T12 (the eval harness and the report builder). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is the T11 and T12 tickets in docs/tickets/ and docs/spec.md (sections 9, 10, 12, 15). The standards side is the "Ground rules" block of the tickets, GLOSSARY.md and docs/adr/ (0003: the batch runs only after the live agent passes the evals on the 13 hand-checked apps; 0004: evidence levels).

Do these yourself as well:
- git fetch, then read the diff with git diff origin/main...HEAD.
- Run npm ci if node_modules is missing, then npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh, and paste the summaries.
- Check that the tests the tickets list as "write first" exist and would really fail if the rule they cover were broken (pick three and reason it through, or break the rule locally and restore it).
- This harness decides whether the product may claim "the agent passed its evals", and its numbers go on a public report page. Try to make it lie:
  - Can a run pass a criterion it should fail (an empty guide, a guide with every band "unknown", a missing app, a run that errored, a fake run)? Are apps that failed counted in the denominator?
  - Does every pass criterion match docs/spec.md section 10 exactly (thresholds, "same band or one apart", which fields count)? List each criterion with spec text against code.
  - Can the expected answers or the hand-checked guides reach the agent under test (prompts, cache, the guides table, a 30-day cache hit that returns the hand-checked guide instead of a fresh run)?
  - The judge (eval/judge.ts): it reads guide text that came from web pages. Can that text steer its verdict? Is the judge's output parsed strictly, and what happens on a malformed or refused answer? The builder saw the judge flip one fact between two identical calls at effort low: say how the harness should handle that (the master's leaning: three votes per fact, majority wins, the number of split votes is reported).
  - Fake mode: can fake rows ever be written to the committed data/report.json or shown on /report without the word fake? Is eval_run.fake always set by code?
  - Money: is --max-usd enforced before each call, does it count failed runs and judge calls, and can a crash lose the record of what was spent? Check costs against agent/config.ts prices.
  - scripts/build-report.ts: every number must be computed from run files; none typed by hand. Check the medians and the verified share against shared/guide.ts verifiedShare.
- Three open points from the builder; give a recommendation on each:
  1. TARGET_SECONDS is 150 in eval/compare.ts, while docs/measurements/t00.md and the spec promise a guide within 90 seconds. Which number does the spec's pass criterion name?
  2. Xero's hand-checked band is "unknown", so the agent can never agree on it. (The master's leaning: a row whose expected value is unknown is left out of the score and listed as "no expected value", never counted as a pass.)
  3. Real runs need the runGuide of PR #4, because the stub's ?raw import fails under tsx. Check how eval/run.ts will load the real runGuide and its prompt files outside Vite.
- T11 (data/batch/list.json): 87 unique apps, none of the 13 hand-checked ones, every slug is what shared/slug.ts normalise returns for its name, every status comes from docs/research/composio-toolkits.json through composioStatus and is not typed by hand, and the choice of apps is explained by a rule a reader can check (popularity or category), not by taste.
- shared/report.ts: the new eval_run fields are optional, so the data/report.json on main still parses. Say whether the field names and units are clear enough for the UI builder to wire without asking.
- Look for: secrets or keys in any file or fixture; error paths that hide failures; abstractions, options or files the tickets did not ask for.
- Do not make real API calls: the tests are offline.

Rules: read-only. Do not edit, commit, push, merge, deploy or run any remote command. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. If you use sub-agents, tell each one never to run any orca orchestration command; only you report.

Deliver: post your findings as one comment on the pull request (gh pr comment 7 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, or nit), file and line, what is wrong, a concrete failure it causes, and the smallest fix. End with a clear recommendation: merge, merge after the listed fixes, or do not merge. Keep it short: no praise, no summary of what the code does.
