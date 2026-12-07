# Hybrid agent (pull request #42): merge main, then the paid measurement

You are a fresh builder taking over pull request #42 (branch GagDrag/t27-quotes-fallback, checked out in this worktree) in the repo GagDrag/oauth-app-readiness. The earlier builder's session is nearly full; the code is reviewed and its review fixes are in. The owner has now said, word for word: "yes to the ~3 USD hybrid measurement (PR #42); merge it only if no-guide runs stay near 0 and key facts are at least main's 27."

Read first: the pull request body and comments (gh pr view 42 --json body,comments), docs/measurements/t27.md, docs/measurements/t26.md (eval run 4 on the PR #30 agent), docs/redteam.md on origin/main (item 1: all 3 "Researching again" restarts failed because the model typed citation markers as text), the review of pull request #48 (gh pr view 48 --json comments -q ".comments[-1].body": it names the one conflicting hunk in agent/parse.ts and how to resolve it), eval/README or eval/run.ts for how a run is recorded, docs/spec.md section on the eval.

What the hybrid is: main's research request stays the first attempt, unchanged (a sha256 test pins it); only when the first attempt comes back with no citations does the retry use a request that asks for quotes, which code checks against the fetched pages; the retry fails when none of its claims is proven.

## Part 1, no spend

1. Merge origin/main (61db7a0 or later) into the branch. Resolve agent/parse.ts as the #48 reviewer says (main's typed-marker strip stays; your unglue call after it). The pin test on main's first request must still pass unchanged. agent/verify.ts changed on main (#46): keep main's.
2. One known risk (from the fact-check of the red-team): if the model types index markers on the quotes retry (a fact followed by |23-5), the quotes parser finds no URL field and the run fails the same way. Make sure main's marker strip also runs in quotes mode on the fields before the URL, and add tests with the real lines (the red-team's saved runs are in C:/Users/Eronix/Code - Orca Workspaces/Composio-Task/mini-red-team; read only).
3. npm test, npm run typecheck, npm run build, npm run build:fn, bash scripts/secret-scan.sh. Push.

## Part 2, the paid measurement (budget: stop at 4.50 USD in total for this part)

The key comes from the main checkout's file, never copied, printed or committed: --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars
4. The 13-app eval with the judge, as runs 3 and 4 were run (the earlier builder's command: npx tsx --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars eval/run.ts --max-usd 3.6 --note "agent GagDrag/t27-quotes-fallback at (your head sha) (hybrid: main first, quotes on retry)"). Check the flags against eval/run.ts first. Result files: main has runs 1 to 3; run 4's file (eval/results/2026-12-07.json) exists only on the PR #30 branch and has today's date. Your run is also today: do not overwrite anything; find out how the eval names its file and how /report builds its run history, and make sure this branch ends with runs 1 to 3, run 4 (brought over from origin/GagDrag/t26-citations-reliability, labelled as the PR #30 candidate agent) and your run 5, each shown on /report with what agent it measured. The owner's rule: the report keeps every run, FAILs included.
5. Then the direct test of the red-team failures, through the same agent code (not the eval): Twitch twice and Beeminder twice (the apps whose restarts failed), about 0.6 USD. Find the smallest way to run one app end to end locally with this branch (the function in fn/ served locally, or the batch script's runner with a one-off list outside data/). Record for each: did the first attempt come back uncited, did the quotes retry run, how many claims it proved, guide or no guide, cost, time. These guides are not to be saved into data/.
6. Write docs/measurements/t27.md: the table main (run 3) versus PR #30 (run 4) versus hybrid (run 5) on the same apps: runs that ended with no guide, restarts or retries, zero-source requests, key facts stated / partial / missing / contradicted, stage bands, difficulty exact, median verified share, unverified claims, median cost and time; the retried apps scored separately; then the Twitch and Beeminder rows. Say plainly whether the owner's rule is met: no-guide runs near 0 AND key facts stated at least 27 (count on the same apps as run 3, and say if an app that had no guide in run 3 now has one, with its facts shown separately so the comparison is fair both ways).
7. Update the pull request body. Do not merge.

Report with worker_done: the two numbers of the owner's rule first, then the table in short, total spent, what the master must rule on, your context percent. If the eval stops early or a number looks wrong, report it as it is.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
