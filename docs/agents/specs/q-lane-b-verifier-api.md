# Build: lane B, the verifier and the generate API with abuse safety

You are a builder working in a fresh git worktree of the repo GagDrag/oauth-app-readiness (the main checkout is C:/Users/Eronix/Code/Composio-Task). Your tickets, in this order: docs/tickets/T06-verifier.md, docs/tickets/T07-generate-api.md. Do exactly those tickets. docs/spec.md is the contract, GLOSSARY.md is the vocabulary, docs/adr/ is settled.

Notes from the master (they override the tickets where they differ):
- Base: your worktree starts from the branch night-base, which is main plus the T00 walking skeleton. T00's own PR is still open while its builder measures the live agent, so do not wait for it. Name your branch t06-verifier-api, make one commit per ticket, push, and open ONE pull request against main for all your tickets with gh pr create, the body in a file passed by --body-file. The master reviews and merges; do not merge yourself.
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
- Load the claude-api skill before any code that calls the Claude API. Real API calls may spend at most 1 US dollar in total; keep a running total and report it.
- Another builder is writing agent/research.ts, agent/parse.ts, agent/levels.ts, agent/write.ts and the body of agent/run.ts right now. Do not edit those files. You own agent/verify.ts and worker/.
- The guides table: a review found that json is NOT NULL in migrations/0001_init.sql while the spec makes it nullable so that a "running" row can exist before a guide does. A second migration (0002) that makes json nullable is being added on the T00 branch. Write your code for a nullable json column and do not add a migration yourself; say in your report if you needed one.
- Turnstile: creating the widget and setting TURNSTILE_SECRET and IP_SALT in production are ask-first items for the owner, so they are not available tonight. Build and test with Cloudflare's documented Turnstile testing keys, and make production fail closed: if TURNSTILE_SECRET or IP_SALT is missing, POST /api/generate refuses with a clear message and cached guides still load. List the exact commands the master must run to set the secrets.
- The measured numbers are in docs/measurements/t00.md on origin/t00-walking-skeleton: a run costs about 0.20 US dollars before the verifier, so reserve 0.60 per run as the spec says and record the real cost at the end.
- The first event must reach the browser in under one second: send started and composio before any slow work.
