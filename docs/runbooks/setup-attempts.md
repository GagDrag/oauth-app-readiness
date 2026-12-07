# Runbook: real setup attempts on GitHub, Slack and Google Cloud

Ticket T13. ADR 0005. Spec section 11.

We make one own OAuth app at each of three providers, plug it into Composio as an auth config, make one test connection, time every step, stop before any review, then delete everything. What we see becomes the field notes in `data/field-notes/`. These are the only source of "Tested by us".

## For the owner: what you do

Set aside **about 2 hours**: one sitting, or one sitting per provider. The order is GitHub, Google, Slack. Each provider is cleaned up before the next one starts, so a break never leaves anything behind.

0. **Before anything else (about 5 minutes):** create a free Composio account at platform.composio.dev. Do not create an API key; we only use the dashboard.
1. Have these ready: your GitHub login (with 2FA), a Google account for Google Cloud, and a Slack login. A free Slack developer sandbox comes in step 8.
2. Tell the master you are ready. The agent opens Orca's embedded browser.
3. **GitHub (about 25 minutes).** Sign in to GitHub and to Composio in that browser. The agent fills the forms. You do three things:
   - answer the 2FA or password check when GitHub asks (it asks when the secret is made),
   - copy the client ID and the client secret from GitHub and paste them into the Composio form yourself,
   - click "Authorize" on the GitHub consent screen for the test connection.
4. **GitHub cleanup (about 5 minutes).** Watch the agent delete the app and the Composio parts, and say "yes" when each deletion shows on screen.
5. **Google (about 40 minutes).** Sign in to Google Cloud with your Google account. Accept Google Cloud's terms if it asks; that is your choice, not the agent's. Then the same three jobs: copy and paste the client ID and secret into Composio, and approve the Google consent screen. Google will warn that the app is not verified; you click through ("Advanced", then "Go to ...").
6. **Google cleanup (about 10 minutes).** Same as step 4, plus the test project is shut down.
7. Short break if you like. **GitHub plus Google (about 80 minutes) is the minimum useful sitting**: those two tell us the most. If you run out of time, stop here.
8. **Slack (about 35 minutes).** Sign in to Slack and join the free Slack Developer Program, then make a free developer sandbox (Slack may email you a code or a link; open it). After that, the same three jobs: copy and paste the client ID and secret into Composio, and click "Allow" on the Slack consent screen.
9. **Slack cleanup (about 5 minutes).** Same as step 4.
10. Read the PR the agent opens and check that nothing of yours (IDs, secrets, emails) is in it.

Rules for you: the agent never sees you type a password, and never copies an ID or secret. If it asks you to read one out, say no.

## Who does what

| | Owner | Agent |
|---|---|---|
| Sign-ins, 2FA, passwords, email codes, CAPTCHA | yes | never; it looks away (no screenshots, no page reads) until you say "done" |
| Terms of service and anything that commits you | yes | never clicks them |
| Filling provider and Composio forms (names, URLs, scopes, redirect URI) | | yes |
| Client ID and client secret: copy from provider, paste into Composio | yes | never reads, types or stores them; no screenshots while they are on screen |
| Consent click for the test connection | yes, with your own account | |
| Clock: start and end time of every step | | yes, in its scratchpad (outside the repo) |
| Deletions | confirms on screen | clicks |
| Field notes and PR | checks the PR | writes them |

## Browser

Orca's embedded browser, driven with the `orca` CLI (skill `orca-cli`). The owner signs in inside it, so the sessions stay in that browser. A native window (`orca-computer-use`) is used only if a provider opens one, and only after asking.

## Before each provider (agent)

- Write down the start time. Time each step below in whole minutes, rounded up, and note every wall: 2FA, sudo check, email confirmation, CAPTCHA, terms, waits.
- Never take a screenshot or snapshot while a sign-in page, a 2FA prompt or a client secret is on screen.

## GitHub (OAuth App)

1. Composio: Auth Configs, Create, GitHub, OAuth2, "Use your own developer credentials". Leave the form open and **record the redirect URI it shows and whether it is v1 (`/api/v1/auth-apps/add`) or v3 (`/api/v3/toolkits/auth/callback`).**
2. GitHub: Settings, Developer settings, OAuth Apps, New OAuth App. Name `readiness-test-<date>`, homepage `https://example.com`, callback = the redirect URI from step 1. Device Flow off. Leave "Expire user access tokens" on.
3. Register. Owner generates the client secret (sudo check), then copies the client ID and secret into the Composio form.
4. Agent sets the scopes to Composio's default, saves the auth config, and records the default scopes it saw.
5. Test connection: from the auth config page, start a connection for a test user ID (`readiness-test`). Owner clicks Authorize. Agent confirms the connected account shows **ACTIVE** in Composio.
6. Note what the consent screen said (app name, owner, access asked) and any "Request" button for orgs.

Stop line: no GitHub Marketplace listing, no publisher verification, no org access requests.

## Google Cloud (OAuth client for Gmail)

1. New project `readiness-test-<date>`. Enable the Gmail API.
2. Google Auth Platform, Branding: app name `readiness-test`, support and developer emails = owner's (owner picks them; the agent does not write them anywhere else).
3. Audience: **External**, publishing status **Testing**. Add the owner's Google account as the only test user.
4. Composio: create a Gmail auth config with own credentials. **Record the redirect URI it shows (v1 or v3)** and Composio's default scopes.
5. Data Access: add `https://www.googleapis.com/auth/gmail.send` and Composio's default scopes. Record which ones Google marks sensitive or restricted.
6. Clients, Create client, Web application, redirect URI from step 4, no JavaScript origins. Owner copies the client ID and secret (shown once) into Composio.
7. Test connection as in GitHub step 5. Owner signs in and approves. **Copy word for word** into the notes the unverified-app screen text and any text about the 7-day testing limit. Confirm **ACTIVE**.

Stop line: do not click "Publish app" (Testing to In production), "Verify branding", "Prepare for verification" or "Submit for verification". No Search Console, no Verification Center, no CASA.

## Slack (app in a free developer sandbox)

1. Owner joins the Slack Developer Program and provisions a sandbox. Agent times it, including any wait for the sandbox to be ready.
2. Composio: create a Slack auth config with own credentials. **Record the redirect URI it shows (v1 or v3)** and the user token scopes it asks for.
3. api.slack.com/apps: Create New App, From scratch, pick the sandbox workspace. Name `readiness-test-<date>`.
4. OAuth & Permissions: add the redirect URL from step 2 and the user token scopes from step 2.
5. Basic Information: owner copies the client ID and client secret into Composio. Skip the verification token (no triggers).
6. Test connection as in GitHub step 5. Owner clicks Allow in the sandbox workspace. Confirm **ACTIVE**.
7. Open Manage Distribution **read-only**. Copy word for word the checklist it shows before activation into the notes. Click nothing on that page.

Stop line: on Manage Distribution, tick nothing and never click "Activate Public Distribution". Do not open "Submit to Marketplace". Do not turn on token rotation.

## Cleanup (end of each provider, before the next one)

Each deletion is confirmed on screen by the owner, and recorded as the last field note of that provider.

1. Composio: delete the connected account, then the auth config.
2. GitHub: delete the OAuth App (Settings, Developer settings, OAuth Apps, the app, Advanced, Delete). Check github.com/settings/applications no longer lists it.
3. Google: delete the OAuth client, then shut down the test project (IAM & Admin, Settings, Shut down). Check myaccount.google.com/permissions no longer lists the app.
4. Slack: delete the app (Basic Information, Delete App). The sandbox can stay; it is free and empty.

Nothing may be left: no app, no auth config, no connected account.

## Field notes

`data/field-notes/github.json`, `slack.json`, `gmail.json`. Each is an array of `{ id, date, did, saw, minutes }`, the same shape as `meta.field_notes` in the spec (section 4). Ids are `github-1`, `github-2` and so on. Date is `YYYY-MM-DD`. `did` and `saw` are one or two short sentences each. `minutes` is a whole number.

When the agent could not do a step on its own, `saw` says so and names exactly what stopped it: a 2FA prompt, a sudo check, a CAPTCHA, an email code, terms to accept, a secret on screen, or a consent click. This is the evidence behind the "Agent can do" and "You must do" labels in the guides.

Never in a field note, the PR or chat: a client ID, client secret, token, password, email address or account name. No screenshots in the repo.

Example:

```json
{ "id": "github-3", "date": "2026-12-07", "did": "Generated the client secret.", "saw": "The agent could not do this alone: GitHub asked for a 2FA code (sudo check) before showing the secret, and the secret on screen is for the owner to copy. The secret is shown once.", "minutes": 2 }
```

## Done when

- Three field-note files that the T00 `FieldNote` shape accepts, checked in the PR with `Meta.shape.field_notes`.
- PR body: a table of steps and minutes per provider, every surprise, and the cleanup confirmations.
- `bash scripts/secret-scan.sh` clean.
