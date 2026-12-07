# T13: Setup-attempt runbook and field notes

**Lane:** D (field work). **Depends on:** T00; the owner must be present for the browser sessions. **Branch:** `t13-setup-attempts`.

## Goal

Real setup attempts on GitHub, Slack and Google Cloud (ADR 0005): create an OAuth app, plug it into Composio, make one test connection, time every step, stop before any review submission, then delete everything. The field notes are the only source of "Tested by us".

## Read first

docs/spec.md section 11; docs/adr/0004, 0005; GLOSSARY.md (**field note**, **test connection**, **auth config**); docs/research/composio-auth.md section 3; the GitHub, Slack and Gmail sections of the provider research.

## May touch

`docs/runbooks/setup-attempts.md`, `data/field-notes/github.json`, `data/field-notes/slack.json`, `data/field-notes/gmail.json`.

## Provides

Field notes as arrays of `{id, date, did, saw, minutes}` (same shape as `meta.field_notes`; ids like `github-1`).

## Work

1. Write the runbook first and get the master's OK on it: prerequisites (owner logged in to GitHub, a free Slack developer sandbox, a Google Cloud account, a Composio account), the browser to use (Orca's embedded browser, where the owner signs in), what the agent does and what the owner does, the stop line, and the cleanup list.
2. Per provider: create the OAuth app with the redirect URI the Composio auth config form shows (record whether it is v1 or v3); the owner pastes the client secret into Composio by hand; create the auth config; make one test connection with the owner's own account; note every wall (2FA, email confirmation, CAPTCHA, terms) and the minutes for each step. Google: External, Testing mode, `gmail.send` and Composio's default scope, and note the unverified screen and the 7-day testing warning text. Stop before "Submit for verification", "Activate public distribution" review, or any Marketplace step.
3. Cleanup and record it as the last field note of each provider: delete the connected account and the auth config in Composio; delete the GitHub OAuth app; delete the Slack app; delete the Google OAuth client and shut down the test project. Confirm each deletion on screen.
4. Field note text: what we did, what we saw, minutes. Dated. Short. No screenshots in the repo.

## Done when (evidence)

- Runbook merged; three field-note files that the T00 `FieldNote` shape accepts (add a quick check in the PR using `Meta.shape.field_notes`).
- PR body: a table of steps and minutes per provider, every surprise, and the cleanup confirmations.
- `bash scripts/secret-scan.sh` clean.

## Skills to load

orca-cli (embedded browser), orca-computer-use only if a native window is needed, mattpocock-skills:wizard if a guided runbook helps the owner.

## Must not

See, type or store any password. Write a client ID, secret or token into any file, note, commit or chat message. Submit anything for review. Leave any app, auth config or connected account behind.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t13-setup-attempts` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
