# T00: Walking skeleton

**Lane:** none (runs alone, first). **Depends on:** nothing. **Branch:** `t00-walking-skeleton`.

## Goal

Stand up the repo so every later ticket has a stable contract: the shared guide schema with tests, one hand-checked guide (GitHub) rendered end to end from D1, test and build commands, a deploy to workers.dev, stubs with final signatures for the run logic, and (only if `ANTHROPIC_API_KEY` is in `.dev.vars`) a measured spike that sets the researcher model, the tool-call caps and the latency target.

## Read first

docs/spec.md (all), docs/research/agent-design.md sections 1, 3, 7 and "Recommended architecture", docs/research/providers-selfserve-byo.md GitHub section, docs/research/composio-auth.md section 7.

## May touch

Repo root config (`package.json`, lockfile, `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`, `wrangler.jsonc`, `.dev.vars.example`), `shared/`, `agent/run.ts`, `agent/verify.ts`, `agent/config.ts`, `worker/`, `web/`, `migrations/0001_init.sql`, `data/guides/github.json`, `data/batch/list.json` (empty array), `data/report.json` (small valid sample), `data/data.test.ts`, `scripts/load-guides.ts`, `scripts/measure.ts`, `docs/measurements/t00.md`.

## Provides

- `shared/guide.ts`: `Level`, `Verify`, `Claim`, `DraftClaim`, `bodyOf(claim)`, `Meta`, `Guide` (with the six rules in spec section 4), `GuideDraft = bodyOf(DraftClaim)`, `verifiedShare(guide)`, exported TS types.
- `shared/events.ts`: `RunEvent` (Zod discriminated union, spec section 6) and `toSse(event)` / `parseSse(chunk)`.
- `shared/report.ts`: `Report` schema (eval rows per app and field, hand-check log entries, field notes).
- `shared/composio.ts` + `shared/composio-caveats.json`: `composioStatus(slug)` and `findToolkit(name)` over docs/research/composio-toolkits.json (spec section 5). Caveat entries carry source URL, quote and checked date. Seed them from docs/research/composio-auth.md sections 2 and 6: hubspot, slack, gmail, googledrive, zoom, outlook, googleads.
- `shared/slug.ts`: `normalise(query) => {slug, app, toolkit} | {error}` with the alias map in spec section 9.
- `shared/fixtures/run-events.sample.jsonl`: a hand-written, schema-valid run of about 40 events for "slack" ending in `guide`, `verify` and `done`.
- `agent/run.ts`: `runGuide(query, sink, deps): Promise<Guide>` stub that replays the fixture with short delays. `agent/verify.ts`: `verifyGuide(guide, pages, sink, deps): Promise<Guide>` stub that returns the guide unchanged. Final signatures; T05 and T06 replace the bodies.
- `agent/config.ts`: pinned model IDs (`claude-sonnet-5-5`, `claude-haiku-5-5`), tool versions (`web_search_20260318`, `web_fetch_20260318`), beta headers, price table.
- Worker: `GET /api/status`, `GET /api/guides`, `GET /api/guides/:slug` from D1, and a `POST /api/generate` stub that streams the fixture through `runGuide` with no checks (T07 replaces it).
- Web: Vite + React + React Router with routes `/`, `/g/:slug`, `/new`, `/report`, `/method`. Each route is a placeholder component in its own folder (`web/home/`, `web/guide/`, `web/live/`, `web/report/`, `web/method/`), so lane A tickets never edit the same file. `web/guide/GuideView.tsx` with props `{guide: Guide}` renders the guide plainly. `web/base.css` holds shared colours and type.
- D1 database `guides_db`, migration with the `guides` and `runs` tables from spec section 7. `scripts/load-guides.ts [--local|--remote]` validates and upserts every file in `data/guides/` and `data/batch/guides/`.
- npm scripts: `dev`, `build`, `test`, `typecheck`, `deploy` (build, then `wrangler deploy`), `load:local`, `load:remote`.

## Tests to write first

Test-first (write them red, then make them pass):
- `shared/guide.test.ts`: the GitHub seed passes; each of the six rules rejects a crafted bad guide (docs claim without quote; community without URL; `tested` in an agent-generated guide; `tested` without a matching `#fn-` note; `javascript:` URL; unknown key; not-found entry with no checked URL); `verifiedShare` counts; the JSON Schema of `GuideDraft` (via `z.toJSONSchema`) has no optional properties, no `anyOf`/`oneOf` unions over 16, no `$ref` cycles, and `additionalProperties: false` on every object.
- `shared/composio.test.ts`: github → managed, hubspot → managed_caveat, xero → own_app_needed, shopify → own_app_needed, a DCR-only slug such as `21st_mcp` → no_app, "notarealapp" → not_in_composio.
- `shared/slug.test.ts`: "Gmail", "https://www.gmail.com/inbox", "Google" → gmail; "X" → twitter; "Confluence" → jira; 101 characters → error; "<script>" → error.
- `shared/events.test.ts`: every line of the fixture parses; `toSse` then `parseSse` round-trips.
- `data/data.test.ts`: every file in `data/guides/` passes `Guide` and its slug equals its file name.

## Work

1. Scaffold with the Cloudflare Vite plugin (React SPA plus Worker), `assets.not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`, `observability.enabled: true`, compatibility date today. Worker name `oauth-app-readiness`.
2. Write `data/guides/github.json` from the research GitHub section: two tracks (OAuth App, GitHub App), badge `hand_checked`, real quotes, `verify: "pending"`. T08 refines it later.
3. `wrangler d1 create guides_db`, apply the migration locally and remotely, load guides, deploy.
4. Add `TURNSTILE_SECRET`, `TURNSTILE_SITE_KEY`, `IP_SALT`, `DAILY_SPEND_CAP_USD` (empty) to `.dev.vars.example`.
5. **Measured spike (only if `ANTHROPIC_API_KEY` is set in `.dev.vars`; at most 4 USD in all: 3 apps × 2 researcher models).** Add a temporary route `POST /api/_measure` guarded by a `MEASURE_TOKEN` secret. It runs (a) one research call per app (Slack, Gmail, Shopify) with each researcher model (Claude Sonnet 5.5 and Claude Haiku 5.5), using the starting config from spec section 6 (adaptive thinking with `display: "updates"`, effort medium, web search max 5, web fetch max 8 with citations, top-level `cache_control`, handle `pause_turn`), streaming the result back, and (b) one writer call with `zodOutputFormat(GuideDraft)` on a canned 5-claim table, to prove the schema compiles. Deploy, call it six times, read CPU time per call from Workers Logs or `wrangler tail`. Record in `docs/measurements/t00.md`, per call: wall time, time to first event, searches, fetches, input/output/cache-read/cache-write tokens, cost, Worker CPU ms, and whether (b) compiled. End the file with the decision the spec defers to it: researcher model, search and fetch caps, and the latency target we promise (median time to guide on screen), each with the numbers behind it. Then delete the route and the `MEASURE_TOKEN` secret and redeploy. `scripts/measure.ts` is the client. If CPU time is over 10 ms, stop and tell the master before merging. If the key is missing, say so in the PR and skip this step.

## Done when (evidence)

- `npm test` → all suites pass (paste the summary).
- `npm run typecheck` and `npm run build` → exit 0.
- `npm run deploy` → prints the workers.dev URL.
- `curl -s https://<worker>.workers.dev/api/status` → `{"ok":true,"generation":"open",...}`.
- `curl -s https://<worker>.workers.dev/api/guides/github | jq .meta.slug` → `"github"`.
- Opening `/g/github` on the live URL shows the GitHub guide (paste a screenshot or the rendered text).
- `curl -sN -X POST .../api/generate -d '{"query":"slack"}'` streams the fixture events.
- `docs/measurements/t00.md` exists with the numbers, or the PR says the key was absent.
- `bash scripts/secret-scan.sh` → clean.

## Skills to load

cloudflare:frameworks-on-cloudflare, cloudflare:workers-best-practices, cloudflare:wrangler, mattpocock-skills:tdd, mattpocock-skills:codebase-design, claude-api (before the measured call). Use Context7 for Zod 4 (`z.toJSONSchema`), the Cloudflare Vite plugin and React Router.

## Must not

Build real UI, the real agent or the abuse checks (later tickets). Add a web framework to the Worker (no Hono). Use KV, a Durable Object, a paid plan or a custom domain. Leave the measure route or its secret deployed. Spend more than 4 USD.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t00-walking-skeleton` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
