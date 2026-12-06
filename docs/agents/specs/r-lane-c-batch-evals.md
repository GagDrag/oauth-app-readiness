# Build: lane C, the batch list and the eval harness

You are a builder working in a fresh git worktree of the repo GagDrag/oauth-app-readiness (the main checkout is C:/Users/Eronix/Code/Composio-Task). Your tickets, in this order: docs/tickets/T11-batch-list.md, docs/tickets/T12-eval-harness.md. Do exactly those tickets. docs/spec.md is the contract, GLOSSARY.md is the vocabulary, docs/adr/ is settled.

Notes from the master (they override the tickets where they differ):
- Base: your worktree starts from the branch night-base, which is main plus the T00 walking skeleton. T00's own PR is still open while its builder measures the live agent, so do not wait for it. Name your branch t11-batch-evals, make one commit per ticket, push, and open ONE pull request against main for all your tickets with gh pr create, the body in a file passed by --body-file. The master reviews and merges; do not merge yourself.
- First run npm ci (there is no node_modules in a fresh worktree).
- Git identity is already GagDrag. No "Co-Authored-By" line and no "Generated with" line in any commit or PR body.
- Secrets: .dev.vars is not in this worktree. If a ticket needs it, copy it from C:/Users/Eronix/Code/Composio-Task/.dev.vars with cp. Never print, cat, log, paste or commit it or any value from it.
- Environment: Windows 11 with Git Bash. The site is live at https://oauth-app-readiness.ojassuniljoshi.workers.dev (skeleton only).
- Remote actions are the master's job tonight: wrangler deploy, remote D1 migrations, remote D1 loads, wrangler secret. Do not run them. Build and test locally, and write the exact command and the directory to run it from into your report.
- Nobody is watching your terminal tonight, and auto mode is on. If a command is blocked or needs a permission answer, do not try to get around it: write the exact command into your report and move to your next item. Write files with your file tools, never with heredocs, and avoid shell commands that contain a dollar sign followed by a brace, or backticks.
- Before every push: npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh.
- Load the skills each ticket names before the work they cover. Tests first where the ticket says so (mattpocock-skills:tdd).
- You may use your own sub-agents. Check their work yourself.
- If your context passes about 80 percent, stop, commit and push what you have, write a handover (what is done, what is left, exact next commands) into the PR body or a file in your scratch area, and report with worker_done so a fresh worker can take over.
- Report with worker_done: the PR URL, the evidence each ticket asks for (pasted, not described), anything that differs from the spec, every blocked command, and anything the master must decide. A check that fails and that you could not fix is a result to report plainly.
- If you use sub-agents, tell each one never to run any orca orchestration command. Only you report to the master, once, when all your tickets are done and the PR is open.
- Three other builders are writing data/guides/, data/handcheck/ and eval/facts/ for the 13 hand-checked apps (PRs #2 and #3 are open, a third is in progress). Do not edit those files; read them from origin/t08-seeds-selfserve and origin/t09-seeds-review if you need examples (git fetch, then git show).
- runGuide is still a stub that replays a fixture; the real one arrives with another PR. Build and test the harness against the runGuide signature in agent/run.ts with the stub and with crafted guides. Do not run a real eval: that is ticket T16 and it costs the owner money. A real API call to try the Haiku judge may spend at most 0.50 US dollars in total.
- The measured cost is about 0.22 US dollars per guide (docs/measurements/t00.md on origin/t00-walking-skeleton), so all 87 fit under the 40 dollar cap. Still order the list by priority as the ticket says, with every Composio status value in the first 20 ranks.
- For the list of 87, prefer apps a developer building an agent is most likely to connect, and include a few where the answer is surprising (a no-app toolkit, an app with a managed app that carries a caveat).
