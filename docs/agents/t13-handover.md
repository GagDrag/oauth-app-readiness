# T13 handover: Google and Slack setup attempts

For a fresh session that runs the Google attempt, then Slack, with the owner. GitHub is done (PR #56, branch `t13-setup-attempts`). Google and Slack go in a second pull request.

## Read first

- `docs/runbooks/setup-attempts.md`: the approved runbook. Follow it exactly; Google section, then Slack, each cleaned up before the next.
- `docs/tickets/T13-setup-attempts.md`, `GLOSSARY.md`, `docs/spec.md` sections 4 and 11.
- `data/field-notes/github.json` for the note shape and tone, and the PR #56 body and review comment (`gh pr view 56 --json comments`) for what a reviewer checks.

## Owner's rules, word for word

"(I log in myself; agents never see passwords; no secrets saved)". Stop and hand over at every login, 2FA, sudo or passkey check, CAPTCHA, email code, terms page, consent click, or a secret on screen. Never read, type, copy, store or screenshot a password, client secret or token. The owner copies the client ID and secret into Composio. No payments, plan changes or new accounts beyond the runbook. Stop before "Publish app", "Submit for verification", "Activate Public Distribution" or any Marketplace step.

## Browser

Orca's embedded browser through the `orca` CLI (`orca skills get orca-cli --reference browser`). Commands that worked:

- `orca tab create --url <url> --focus --json` (gives `browserPageId`), `orca goto`, `orca snapshot --page <id> --interactive`, `--selector main` or `"[role=dialog]"` to keep output small, `orca click/fill --element @eN`.
- While the owner is on a sign-in or secret page, do not snapshot. Check only the host: `orca eval --page <id> --expression "location.host" --json`, or wait with `orca wait --page <id> --fn "location.host !== 'login.composio.dev'" --timeout 590000`. Do not wait with `--url` on a sign-in page: the sign-in URL contains the dashboard name in its redirect parameter and matches at once.
- A provider consent screen opens as a popup page (`popup-<n>` in `orca tab list --json`). It can close within seconds once the owner clicks, so read it first if the notes need its text (see "What went wrong").
- Some GitHub pages put the client ID in the URL (Authorized OAuth Apps detail page). Never copy a URL from tool output into a note, PR or chat.

The two browser tabs from GitHub are still open in this worktree (a Composio tab and a GitHub tab). The owner is signed in to Composio in that browser.

## Composio dashboard paths (seen 2026-12-07)

- `platform.composio.dev` redirects to `login.composio.dev` (owner signs in), then lands on a consumer view ("For you").
- Auth configs: the "FOR YOU Switch" button at the top left, then "PLATFORM Build agents with the Composio SDK", then the project card, then close the "Firewall" upsell pop-up, then "Auth Configs" in the left menu.
- Create: "Create Auth Config", pick the toolkit (Gmail and Slack are in the first list), set Config Name to `readiness-test-<date>`, Next, choose "Your Own Credentials". The form then shows Client id, Client secret, the Redirect URI (read-only) and the default scopes. Record the redirect URI and whether it is v1 or v3, and the scopes, right then.
- Save with "Create Auth Config" inside the dialog (click by XPath `//div[@role='dialog']//button[normalize-space()='Create Auth Config']`; two buttons share the name).
- Test connection: open the auth config's own page (`.../auth-configs/<ac_id>`; clicking the row did not open it, `goto` did), then "Connect Account". It asks no user ID and opens the provider's consent popup at once.
- Before clicking Save, check only that the two credential fields are not empty: `orca eval` returning `value.length > 0` per field, never the values.

## Cleanup order (each deletion confirmed on screen by the owner)

1. Composio connected account: auth config page, row menu, Delete. The GitHub dialog had "Also revoke the token at {provider}" ticked; note whether Google and Slack show it.
2. Composio auth config: the "..." menu next to "Manage Config", Delete. Check it is gone from the Auth Configs list.
3. Provider: Google, delete the OAuth client then shut down the project, and check myaccount.google.com/permissions. Slack, Basic Information, Delete App.

## Recording notes AT THE TIME (the review's main lesson)

The GitHub notes were written after the attempt from the transcript, and three facts were added only after the review. Do it at the time instead:

- After every step, append one line to the scratchpad clock file with the local time, the step and what you saw, before doing the next step.
- For every fact that will go into a note, keep the record from that moment: the snapshot or `orca eval` output that shows it. If a note will say "X was ticked", the record must be the snapshot that shows `[checked=true]` before you touched it. Take a screenshot (`orca screenshot --page <id>`) only when no sign-in page, secret or personal data is on screen, and keep it in the scratchpad, never in the repo.
- Time only while the owner is live: the owner says "back" when they start a step and "done" when they finish. Do not count time the owner is away.
- Write down who saw what: "the agent saw" or "the owner reported". When the agent did not look, say so.
- Read a consent or warning screen before telling the owner to click. Google: copy word for word the unverified-app screen and any 7-day testing text (runbook step 7). Slack: copy the Manage Distribution checklist word for word, click nothing.

## The tested-claim rule (for the later fold)

A "Tested by us" claim says only what a note says. Its `#fn-<id>` source quotes that note's own words or has no quote. Docs or community parts stay separate claims at their own level. `data/data.test.ts` checks that each guide's `meta.field_notes` equals `data/field-notes/<slug>.json` and that every `#fn` quote appears in the note.

## What worked and what did not in the GitHub attempt

- Worked: the agent did the Composio form, the GitHub app form, saving the auth config, starting the test connection and every deletion alone. Hand-over lines in the terminal, one short line each, worked once the owner was at the PC.
- Did not: the owner was away for about 35 minutes at the Composio sign-in; the first wait was timed in, and the notes had to be fixed. The consent popup closed before the agent read it, so the organization Request button was never recorded. The owner asked questions mid-step; that time was in the clock and had to be estimated out.
- Owner-only steps seen: Composio sign-in, GitHub passkey sign-in before the client secret, copying the ID and secret into Composio, the Authorize click, the final on-screen confirmation.

## Records from the GitHub attempt

No screenshots were taken. The records are:

- The clock file: clock.txt in that session's scratchpad folder, outside the repo (local times, IST).
- The tool outputs of this session, with UTC timestamps, in that session's Claude Code transcript (a .jsonl file in the local Claude projects folder, outside the repo).

The three observations added to the notes after the review, and their records from the time (transcript line, UTC time):

| Note | Observation | Record |
|---|---|---|
| github-3 | "Expire user access tokens" was already ticked when the form opened | line 485, 06:36:43: the first snapshot of the new-app form, before any fill or click, shows `checkbox "Expire user access tokens" [checked=true, ref=e33]` |
| github-7 | The delete dialog had "Also revoke the token at GitHub" ticked when it opened | line 702, 06:54:59: snapshot of the "Delete GitHub connection?" dialog right after it opened, `checkbox "Also revoke the token at GitHub" [checked=true, ref=e262]`; the next action clicked Delete without touching it |
| github-7 | The app left Authorized OAuth Apps right after the connected-account delete, while the OAuth App still existed | line 731, 06:55:36: `authorized-list mentions readiness: false` on github.com/settings/applications. The auth config was deleted later (line 775, 06:57:01) and the OAuth App later still (line 809, 06:58:59, `oauth apps mentions: false` after the delete) |

Lines 1725 to 1733 (09:54 UTC) are a later search of the transcript, not new observations.

## State now

- Branch `t13-setup-attempts`, PR #56 open (GitHub notes, the GitHub fold, the review fixes), not merged.
- Nothing exists at Google, Slack or Composio from these attempts; GitHub and Composio are clean.
- The agent's clock for Google and Slack has not started.
