# T15: Production deploy

**Lane:** none. **Depends on:** T01-T07 merged. **Branch:** `t15-production-deploy`.

## Goal

The real site live on workers.dev with Turnstile, secrets, D1 data and observability, smoke-tested with one real run.

## Read first

docs/spec.md sections 3, 7, 12, 13; docs/adr/0007, 0008; docs/measurements/.

## May touch

`wrangler.jsonc`, `docs/measurements/t15.md`. Nothing else; file bugs to the master.

## Work

1. Create a Turnstile widget (managed mode) for the workers.dev hostname with the Cloudflare API or dashboard; put the site key in vars and the secret with `wrangler secret put TURNSTILE_SECRET`. Also `ANTHROPIC_API_KEY` (a dedicated key from the owner), `IP_SALT` (random), `DAILY_SPEND_CAP_USD=10`.
2. Apply migrations remotely, `npm run load:remote`, `npm run deploy`.
3. Smoke test on the live URL: status, index, three guide pages, one real generation of an app outside the library (record time to first event, time to guide, total time, cost, Worker CPU ms from Workers Logs) in `docs/measurements/t15.md`. If CPU is over the Free limit or the run fails, stop and tell the master.
4. Check a closed tab mid-run: does the D1 row end `failed` and the next request run again? Record it (this decides T20).

## Done when (evidence)

Paste: deployed URL; curl of `/api/status`; screenshots of home and one live run; `docs/measurements/t15.md`; secret scan clean.

## Skills to load

cloudflare:wrangler, cloudflare:workers-best-practices, cloudflare:turnstile-spin, cloudflare:workers-development (logs).

## Must not

Upgrade to a paid plan, add a custom domain, or commit any secret. Make the GitHub repo public (ADR 0008: the owner decides at submission).

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t15-production-deploy` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
