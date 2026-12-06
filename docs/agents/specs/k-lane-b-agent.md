# Build: lane B, the research call, the writer and runGuide

You are a builder working in a fresh git worktree of the repo GagDrag/oauth-app-readiness (the main checkout is C:/Users/Eronix/Code/Composio-Task). Your tickets, in this order: docs/tickets/T04-research-call.md, docs/tickets/T05-writer-and-run.md. Do exactly those tickets. docs/spec.md is the contract, GLOSSARY.md is the vocabulary, docs/adr/ is settled.

Notes from the master (they override the tickets where they differ):
- Base: your worktree starts from the branch night-base, which is main plus the T00 walking skeleton. T00's own PR is still open while its builder measures the live agent, so do not wait for it. Name your branch t04-agent, make one commit per ticket, push, and open ONE pull request against main for all your tickets with gh pr create, the body in a file passed by --body-file. The master reviews and merges; do not merge yourself.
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
- Load the claude-api skill before any code that calls the Claude API, and check every parameter, beta header and model id against it. The values in agent/config.ts were pinned by the T00 builder from that skill, not measured.
- The T00 builder is measuring the research call right now (3 apps x 2 researcher models). Before you fix the researcher model, the tool-call caps or the effort level, look for docs/measurements/t00.md on the branch origin/t00-walking-skeleton (git fetch, then git show origin/t00-walking-skeleton:docs/measurements/t00.md). If it is not there yet, build with the starting values and keep them in agent/config.ts only, so they change in one place. The master will message you when the numbers are in.
- Real API calls cost the owner money: recording fixtures and trying the pipeline may spend at most 3 US dollars in total. Keep a running total and report it.
- The official-domain list comes from the model's own DOMAINS line, so a page could try to talk the model into naming a blog as official. Keep the list in the guide's sources so a reader can see which hosts were treated as official, and never let a host on the community list count as official.
