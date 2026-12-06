# Fix the auth config step in all 13 hand-checked guides

You work in the repo GagDrag/oauth-app-readiness, on a new branch from main. Small, careful data fix. Read first: GLOSSARY.md, docs/spec.md section 4, docs/adr/0006 (agent brief), and the last comment on pull request #6 (gh pr view 6 --json comments), finding D1.

## What is wrong

An earlier ruling by the master split the Composio auth config step in each guide into two steps: an "agent" step that creates the auth config, then a "you" step that pastes the client ID and secret. The second checker of PR #6 found that this cannot work: Composio's toolkit pages list client_id and client_secret under auth_config_creation.required, so the auth config cannot be created before the human has the secret. The agent brief is built from these steps, so today it hands the agent a step it cannot do.

## The fix, in all 13 guides (data/guides/*.json)

1. First confirm the fact yourself for each of the 13 toolkits on its Composio toolkit page (docs.composio.dev/toolkits/<slug> or composio.dev/auth/<slug>): are client_id and client_secret required when the auth config is created? If a toolkit differs, follow what its page says and say so in your report.
2. New shape, where the fact holds:
   - An "agent" step, placed before the provider app is created if the guide needs the redirect URI there: read the default redirect URI and the default scopes from the toolkit's auth fields and prepare the list of scopes to keep. No secret, no login.
   - One "you" step: create the Composio auth config with your own client ID and secret, confirm the callback URL the form shows is the one registered at the provider, and remove the default scopes your tools do not need.
   - No "agent" step creates the auth config.
3. Keep the earlier ruling that still stands: any step that generates, copies, pastes or stores a client secret, token or key is "you"; connect and consent steps are "you"; tell the developer to copy the redirect URI their auth config shows, because Composio pages show more than one.
4. Keep step texts short and at decision level (ADR 0001: no click-by-click). Keep stages and times honest; a source and quote for each changed claim, or Unverified.
5. Also fix the three nits D2, D3 and D4 of that comment (Instagram and X).
6. Log each change in the matching data/handcheck file as a correction with before and after, saying it corrects a master ruling.
7. Check the result: for each guide, print the agent brief (web/lib/brief.ts is on branch origin/t01-ui if it is not on main yet; otherwise read the steps) and confirm that no agent step needs a secret or a login.

## Rules

- Touch only data/guides, data/handcheck and eval/facts. No code.
- Run npm ci, npm test, npm run typecheck, bash scripts/secret-scan.sh and npm run load:local; all must pass.
- Commit as the repo's configured git user. No co-author lines, no "generated with" lines. Push the branch and open a pull request against main with the per-guide list of changes in the body. Do not merge.
- No remote commands, no logins, no accounts. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. Avoid shell commands with ${, backticks or heredocs. If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done.
