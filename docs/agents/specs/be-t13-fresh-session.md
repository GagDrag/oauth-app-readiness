# T13 setup attempts, fresh session

You are a fresh session taking over ticket T13 in this worktree (branch t13-setup-attempts) of the repo GagDrag/oauth-app-readiness. The earlier session wrote the runbook and then exited; no browser was opened and no attempt was started. This session runs with browser use available (Claude in Chrome or computer use).

Read first: docs/tickets/T13-setup-attempts.md, docs/runbooks/setup-attempts.md (the approved runbook: follow it exactly), docs/spec.md sections 4 and 11 (the field-note shape), GLOSSARY.md. Then merge origin/main into this branch (git fetch; main is 6ee0d5f or later) so you have the current guides.

The owner's rules for the attempts, word for word: "(I log in myself; agents never see passwords; no secrets saved)". Order, by the owner: GitHub and Google first; Slack goes last, so it can be dropped if time runs out. You stop and hand over to the owner at every login, 2FA, sudo check, CAPTCHA, email code, terms page, consent click, or a secret on screen; you never read, type, copy, store or screenshot a password, a client secret or a token. The owner copies the client ID and secret himself. The test connection starts from the Composio dashboard; if that button is not there, ask the master before using any API or key. No payments, no plan changes, no new accounts beyond what the runbook names.

Now: do the reading and the merge, check that your browser tool works on a harmless page (say which tool you have), then send the master ONE question (ask) saying you are ready and what the owner must have open, and end your turn. Do not open any provider page or start any attempt until the master replies that the owner is present.

After the attempts: field notes per provider in the shape the ticket names, a pull request (do not merge), and worker_done with what stopped the agent at each step and the time each attempt took.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
