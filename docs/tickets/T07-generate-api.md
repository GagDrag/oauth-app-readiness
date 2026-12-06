# T07: Generate API and abuse safety

**Lane:** B (agent). **Depends on:** T00. **Branch:** `t07-generate-api`.

## Goal

The real `POST /api/generate`: validate, Turnstile, cache, running row, per-IP limit, daily spend cap, then stream `runGuide` events as SSE and persist the guide and the run's cost in D1.

## Read first

docs/spec.md section 7; docs/adr/0007; docs/research/agent-design.md sections 7, 8; `worker/` from T00.

## May touch

`worker/` (except the read routes' behaviour), `migrations/0002_*.sql` if needed, `wrangler.jsonc` vars only.

## Consumes

`runGuide` (stub or real; same signature), `normalise`, `toSse`, `Guide`.

## Provides

The route contract in spec section 7, status codes and JSON error bodies `{error, message}`, `GET /api/status` reporting `paused` when the cap is reached.

## Tests to write first

Test-first, pure functions:
- `worker/limits.test.ts`: `decide({cachedGuide, runningRow, runsTodayForIp, spentTodayUsd, capUsd, reserveUsd, now})` → cached / running / ip_limited / paused / go. Cases: fresh guide (29 days) → cached; 31 days → go; hand-checked any age → cached; running row 5 min → running; 11 min → go; 10 runs today → ip_limited; spent 9.5 + reserve 0.6 > 10 → paused; cap from a missing env var → 10.
- `worker/turnstile.test.ts` with a fake fetch: success, failure, network error (treated as failure).
- `worker/sse.test.ts`: events are framed one per SSE frame and the stream closes after `done` or `error`.

## Work

1. Turnstile siteverify with `TURNSTILE_SECRET`; local dev uses Cloudflare's documented test keys (look them up; do not guess).
2. Reserve: insert the `runs` row with `cost_usd = 0.60` and status running, and the `guides` row status running, before calling the model; on `done` write the real cost; on error mark failed.
3. Stream with a `TransformStream`; write the guide to D1 on the `guide` event and again after `done` with verify statuses.
4. `ip_hash` = SHA-256(IP + `IP_SALT`). Read IP from `CF-Connecting-IP`.
5. Plain messages: "Live generation is paused for today because the daily budget is used up. Every guide in the library still works." and "You have generated 10 new guides today. Try again tomorrow, or browse the library."

## Done when (evidence)

- `npm test` passes.
- Against `wrangler dev` with test keys and the stub runGuide, paste curl output for: cached → 200; new → SSE; same IP 11th time → 429; `DAILY_SPEND_CAP_USD=0.01` → 503 and `/api/status` paused; bad token → 403; 101-character query → 400.
- `wrangler d1 execute guides_db --local --command "select * from runs"` shows the rows.

## Skills to load

cloudflare:workers-best-practices, cloudflare:turnstile-spin, mattpocock-skills:tdd. Context7 or the Cloudflare docs MCP for D1 and Turnstile siteverify.

## Must not

Use KV, the Rate Limiting binding, WAF rules or a Durable Object. Log raw IPs or queries with IPs. Change the read routes' JSON shapes. Call the real model in tests.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t07-generate-api` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
