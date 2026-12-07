# Google and Slack setup attempts with the owner (fresh session, from about 21:00 IST on 7 December 2026)

You are a fresh session taking over the setup attempts for the repo GagDrag/oauth-app-readiness. You work in the existing worktree t13-setup-attempts, because the earlier session's browser tabs and the owner's Composio sign-in live here. The earlier session is at its context limit and takes no new work; do not message it.

## Before the owner arrives (do this now, no browser actions on any provider yet)
1. Read docs/agents/t13-handover.md in this worktree from top to bottom. It is the earlier session's handover: the runbook path, the browser commands that worked, the Composio dashboard paths, the cleanup order, what went wrong with GitHub. One correction to its "State now": pull request #56 (GitHub notes and fold) is merged, and main is at ce0d621 or later.
2. git fetch, then create a new branch t13-google-slack from origin/main in this worktree (keep the untracked handover file; commit it on the new branch). npm ci if needed, npm test once.
3. Read docs/runbooks/setup-attempts.md (Google section, then Slack), data/field-notes/github.json (the note shape), data/data.test.ts (the tests your notes and claims must pass), and the review comments on pull request #56 (gh pr view 56 --json comments) for what a reviewer rejected.
4. Create your scratchpad clock file. Check with orca tab list --json which browser tabs are still open here; do not navigate them yet.
5. Report to the master with orchestration ask or a short status message: "ready", the branch, your context percent, and one line per provider on what the owner must have at hand (which Google account, which Slack workspace). Then wait. The owner comes to YOUR tab at about 21:00 IST, after a five-minute test with the master, and types "go". Start nothing on Google, Slack or Composio before that.

## With the owner: Google first, then Slack, each cleaned up before the next
Follow the runbook exactly. The owner's rules, word for word: "(I log in myself; agents never see passwords; no secrets saved)". Stop and hand over, in one short line, at every login, 2FA, passkey, CAPTCHA, email code, terms page, consent click, payment page, or secret on screen. Never read, type, copy, store or screenshot a password, client secret or token; the owner copies the client ID and secret into Composio. No payment, no plan change, no new account beyond the runbook, no "Publish app", no "Submit for verification", no "Activate Public Distribution", no Marketplace step. If a step asks for a card or a paid plan, stop and record it as a finding.

Evidence rules (the lesson of the GitHub review; a reviewer will check each one):
- Record every observation AT THE TIME: after each step, one line in the clock file (local time, the step, what you saw), and keep the snapshot or eval output that shows it. A note may say only what such a record shows. An observation with no record from the time is marked recalled and cannot carry a "Tested by us" claim on its own.
- Read every consent, warning or checklist screen BEFORE telling the owner to click: Google's unverified-app screen and any testing-mode or 7-day text, word for word; Slack's Manage Distribution checklist, word for word, clicking nothing.
- Say who saw what: "the agent saw" or "the owner reported". If you did not look, say so.
- Time only while the owner is live (the owner says "back" and "done"); leave waits out and say you did.
- Keep the owner's time short: ask one thing at a time, in plain words, and tell them which window to look at. If the owner stops for the night after Google, clean Google up fully, record that Slack was not attempted, and go on to the write-up with Google only.

## Afterwards (no owner needed)
1. Write data/field-notes/<slug>.json for each provider attempted (use the slugs the guides in data/guides already have), in the GitHub notes' shape and tone.
2. Fold them into those guides the way pull request #56 did for GitHub: a "Tested by us" claim says only what a note says, its #fn source quotes the note's own words or has no quote, docs and community parts stay separate claims at their own level, corrections are logged in data/handcheck only when a claim's text really changed (additions are not "corrected"), data/report.json is regenerated the way #56 did it. Update the home scope line or other counts only if a test forces it; list the README numbers that changed in your report instead of editing README.md (a writer has it).
3. npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh. Check that no note, commit or pull request body holds a client ID, a secret, a token, an email address, an account name or a URL that carries an ID. One pull request ("Google and Slack setup attempts: field notes and Tested by us claims"), body with the records table (note, observation, record from the time). worker_done with: the pull request number, what was attempted and cleaned up (confirmed on screen by the owner), minutes per provider, the count of tested claims per guide, the exact commands the master must run (expected: npm run load:remote, then npm run deploy), anything left behind at Google, Slack or Composio, and your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
