# Template: rules block for every worker spec

Paste this block at the end of each spec in this folder, after the task itself.

## How the session is started

- Every Claude session the master starts (workers, reviewers, fixers) runs with Code Mode on: the command "ccd". On this machine "orca orchestration worker-start --agent claude" is the same thing, because ccd is plain claude and Code Mode is on in the environment.
- The one exception is a session that needs browser use (Claude in Chrome or computer use): start it with "ccdn" (Code Mode off): orca terminal create --shell powershell.exe --command "ccdn", then worker-start --terminal <handle>.
- Model: Opus 5.5 at high effort for guides, the agent, the verifier and reviews; Sonnet 5.5 for mechanical work.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1, no secrets): hand the master the exact command. No logins, no new accounts, no payments.
- Money: spend only what the spec allows, count it from result files, and stop at the cap.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- Before every push: npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh. Open a pull request against main; the master test-merges, reviews and merges.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. No sub-agent that only waits or polls. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
