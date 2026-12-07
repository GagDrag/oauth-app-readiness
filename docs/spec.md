# Spec: OAuth app readiness guides

_Written 2026-12-06. Builds on docs/TASK.md, docs/problem.md, GLOSSARY.md, docs/adr/0001-0010 and docs/research/. Words in **bold** are glossary terms; use them exactly._

## 1. What we ship

A public site on workers.dev where an agent builder:

1. Opens a **guide** from a library of about 100 (13 hand-checked, about 87 agent drafts), or
2. Types an app name or URL and watches the live agent research it and write a guide, then the **verifier** check it.

Each guide answers, at the top, in five seconds: how hard, the three **stages** with their times, cost, and what to do today on Composio. Below that: the ordered steps with their **step actor**, requirements, gotchas, blockers, what an agent can do, and what we could not find. Every claim shows its **evidence level** and source. The guide offers Copy as Markdown, Copy agent brief (ADR 0006) and a print stylesheet.

Plus a verification report (what we tested, corrected, could not verify, and how the live agent scored against the 13 hand-checked guides) and a short method page.

## 2. Non-goals

- Click-by-click walkthroughs (ADR 0001). Guides link out for the clicking.
- Accounts, logins, saved lists, comments, user corrections, analytics.
- Creating OAuth apps for users, or submitting anything for **review** on their behalf.
- Non-OAuth auth (API keys, basic auth). A toolkit with no OAuth gets a short "no OAuth app needed" guide.
- Calling Composio's toolkit API (needs a key). We use the static docs/research/composio-toolkits.json.
- A paid Cloudflare plan, a custom domain, KV, Workflows. A Durable Object only through T20.
- Regenerating fresh guides on demand. A guide regenerates only when older than 30 days.
- Search beyond name matching. Dark mode. Translations. Server-side PDF (print stylesheet only).

## 3. Architecture

One Cloudflare Worker on the Free plan (ADR 0008).

| Part | Where | Notes |
|---|---|---|
| SPA | `web/` (Vite + React + React Router) | Static assets. `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`. |
| API | `worker/` | Plain `fetch` handler, no framework. |
| Run logic | `agent/` | `runGuide(query, sink, deps)`. Knows nothing about HTTP. Runs in the Worker and in Node (evals, batch). |
| Contracts | `shared/` | Guide schema, run events, report schema, Composio status, slug normalising. |
| Data | `data/` | Hand-checked guides, batch guides, eval and hand-check results, field notes. |
| DB | D1 `guides_db` | Tables `guides` and `runs` (section 7). |

One read path: every guide, hand-checked or generated, is served from D1. `scripts/load-guides.ts` validates every JSON file in `data/guides/` and `data/batch/guides/` and loads it into D1 (`--local` or `--remote`). The repo files stay the source of truth for those guides.

Toolchain: TypeScript strict, one `package.json`, Vitest for tests, `tsx` for scripts, Node 24, wrangler 4. Commands: `npm test`, `npm run typecheck`, `npm run build`, `npm run dev`, `npm run deploy`, `bash scripts/secret-scan.sh`.

## 4. The guide schema (one source of truth)

**Choice: Zod 4 in `shared/guide.ts`.** The UI, Worker, seeds, evals and scripts import the same Zod objects for types and validation. The writer call gets its JSON Schema from the same objects through the SDK's `zodOutputFormat` helper, so nothing is written twice.

A guide is `{ meta, body }`. The writer produces `body` only. Code builds `meta`. `body` is defined once as a function of the claim shape: `bodyOf(Claim)` for stored guides and `bodyOf(DraftClaim)` for the writer's output.

```ts
Level      = "tested" | "docs" | "community" | "unverified"   // UI: Tested by us, Docs say, Community reports, Unverified
Verify     = "pending" | "confirmed" | "downgraded" | "disputed" | "unreachable" | "no_source"
Claim      = { text, level: Level, sources: {url, quote}[], checked_on: "YYYY-MM-DD", verify: Verify }
DraftClaim = { text, refs: string[] }            // refs = ids from the research claim table, e.g. "c12"
Band       = "minutes" | "hours" | "days" | "weeks" | "months" | "unknown" | "not_applicable"
Stage<C>   = { band: Band, time: C, conditions: C[] }   // band = time from start until this stage opens
Track<C>   = { name, scopes, difficulty: "self_serve" | "review_for_public_use" | "heavy_review" | "partner_gated",
               cost_to_unlimited: "none" | "paid" | "unknown",
               stages: { own_account: Stage<C>, limited: Stage<C>, unlimited: Stage<C> },
               traction_gate: C[] }
Body<C>    = { summary: C,
               tracks: Track<C>[],              // 1-4. First = the scopes Composio requests by default
               composio: { today: C, move_when: C, own_vs_managed: C },
               cost: C[], listing: C[], customer_approval: C[],
               steps: { actor: "agent" | "you" | "wait", stage: "own_account" | "limited" | "unlimited" | "listing", time, claim: C }[],
               requirements: { item, need: "required" | "not_required" | "depends", claim: C }[],
               gotchas: C[], upcoming: { date, claim: C }[], blockers: C[], agent_can: C[] }
Meta       = { schema_version: 1, slug, app, toolkit, composio_status: Status, badge: "hand_checked" | "agent_generated",
               checked_on, not_found: { section, what, checked: string[] }[],
               field_notes: { id, date, did, saw, minutes }[],
               run: { model, cost_usd, seconds } }   // zeros for hand-checked guides
```

Where the ADR 0010 additions live: middle stage = `stages.limited`; production gate = what opens `stages.unlimited`; listing = `listing` (ADR 0002); traction prerequisite = `traction_gate`; **customer-side approval** = `customer_approval`; penalties for staying unapproved = `conditions` of `limited`; dated changes = `upcoming`; verdict per scope tier = one `track` per tier; Composio status and "own app better or worse" = `meta.composio_status` and `composio.own_vs_managed`. Unknowns = `meta.not_found`, never a guess.

Rules enforced in `Guide.superRefine` (test-first):

1. `docs` needs at least one source with an http(s) URL and a non-empty quote.
2. `community` needs at least one http(s) source.
3. `tested` needs `badge = hand_checked` and a source URL `#fn-<id>` that matches a field note. An **agent draft** never holds `tested` (ADR 0004).
4. No sources means `level = unverified` and `verify = no_source`.
5. Source URLs are http(s) or `#fn-` only. Every `not_found` entry names at least one checked URL.
6. Unknown keys are rejected everywhere.

Structured-output limits (Claude rejects optional fields past 24, unions past 16, recursion, string-length keywords): `bodyOf(DraftClaim)` has no optional fields, no nullable fields, no recursion, enums only. A test asserts this on the emitted JSON Schema, and T00 compiles it once against the API.

**Verified share** = claims with `verify = confirmed` out of claims with an http(s) source, shown as "N of M" (`verifiedShare(guide)` in `shared/`). The verifier runs over hand-checked guides too, so every guide has one.

### Where the schema strained (checked against the research)

- **Slack.** Unlisted public distribution works the same day but caps history reads and Slack's terms reserve commercial use for the Marketplace. Held as `limited.conditions`; `unlimited` is the Marketplace after the 10-install `traction_gate`. "Allowed vs technically possible" has no field of its own. The contradiction on existing installs goes into `gotchas` as `unverified`.
- **Google (Gmail).** Needs two tracks: restricted (Composio default, heavy review, CASA) and send-only (sensitive, about 10 business days). Four pre-approval modes (Personal, Internal, Testing, unverified production) squeeze into `own_account` and `limited` conditions. Yearly CASA and the 2027-02-01 agent rule have no "ongoing obligations" field: they go to `cost` and `upcoming`. The redirect-domain forwarder is a step plus a gotcha. "Gmail and Drive share one verification" is lost.
- **GitHub.** No provider gate: `limited` is `not_applicable`, `unlimited` opens in minutes, and the real gate is `customer_approval` (org restrictions on by default). OAuth App vs GitHub App is two tracks, which stretches "track" from scope tiers to app types. Acceptable.
- **Xero.** A price ladder (5 / 50 / 1,000 / 10,000 connections) does not fit three stages. `limited` = up to 5 free or 50 on Core; `unlimited` = certification after 10 customers; the 1,000-connection security assessment drops into conditions. The per-customer cap (5 uncertified apps per org) sits in `customer_approval`, which is a cap, not an approval. The AI-training ban goes to `gotchas`.
- **X.** No review: `limited` is `not_applicable` and `unlimited` equals `own_account`. The gate is billing (`cost_to_unlimited = paid`). Capabilities gated by tier, not scope, and the ban on browser automation go to `gotchas` and `agent_can`. The difficulty enum has no cost axis.

**Rubrics (ruled by the owner's master session after the first eval round, 2026-12-07; they apply to hand-checked guides and to the agent alike):**
- **Difficulty is the kind of gate, not its length.** `self_serve`: no provider review before outside users connect. `review_for_public_use`: a provider review before unlimited use. `heavy_review`: that review includes a security assessment, penetration test or audit of your app, or verification of your business. `partner_gated`: the provider must accept you as a partner. How long it takes is the job of the stage bands.
- **Test users count as limited.** A stage where named outside people can connect under a cap (Google test users, Meta app roles, a beta install link) is `limited`, not `own_account`.
- **Track 1 is the path a multi-user product needs:** the scopes Composio requests by default, for users outside your own account. A one-customer or one-store path is a later track.

## 5. Composio status

Derived in code (`shared/composio.ts`, test-first) from composio-toolkits.json plus a hand-kept `shared/composio-caveats.json` (slug, caveat text, source URL, quote, checked date; each caveat is held to the same rules as any claim):

| Value | Rule | UI label |
|---|---|---|
| `managed` | `managed: true`, not in caveats | Managed app, no known caveat |
| `managed_caveat` | `managed: true` and in caveats (HubSpot, Slack, Gmail, Google Drive, Zoom, Outlook, Google Ads) | Managed app, with a caveat |
| `own_app_needed` | `managed: false`, auth has OAUTH2 or OAUTH1 or S2S_OAUTH2 | Own OAuth app needed |
| `no_app` | `managed: false`, auth has DCR_OAUTH and no OAUTH2/OAUTH1 | **No-app toolkit** |
| `not_in_composio` | no match | Not in Composio |

Guides tell developers to use the default redirect URI from the auth fields on Composio's toolkit page and to confirm the **auth config** form shows the same one (ADR 0010), and every Composio box says moving off the **managed app** forces every user to reconnect.

## 6. The live agent

`runGuide(query, sink, deps) => Promise<Guide>` in `agent/run.ts`. `deps` = `{ anthropic, fetch, now, log }`. `sink(event: RunEvent)` receives every event. Steps:

1. **Normalise** (`shared/slug.ts`): trim, max 100 chars, allowed characters only; strip scheme, `www.`, path and TLD; lower-case; match a toolkit by slug or name. Send `started` and `composio` at once (first visible progress under 1 s).
2. **Research call** (`agent/research.ts`). Claude Sonnet 5.5, `thinking: {type: "adaptive", display: "updates"}`, effort `medium`, a task budget, top-level `cache_control`, `web_search_20260318` (max_uses 5) and `web_fetch_20260318` (max_uses 8, citations on, `max_content_tokens` 6000). Both web tools carry `allowed_callers: ["direct"]`: measured in T00, the default left 0 of 155 claim lines with a citation. No client tools. The user message holds the JSON-encoded query and the Composio toolkit page URL, so web fetch may open it. The system prompt says fetched content is untrusted data. Handle `pause_turn` (at most 3 resumes). Stream `search`, `read`, `read_failed`, `progress`.
3. **Claim lines.** The model writes one fact per line: `C|<section>|<text>`, `NF|<section>|<what>|<url>,<url>`, and one `DOMAINS|<host>,<host>` line naming the provider's official domains. `agent/parse.ts` (test-first) turns text blocks and their citations into a claim table `{id, section, text, citations:{url, cited_text}[]}` and emits `claim` and `not_found` events. When five or more claims came back and none has a citation, the run sends `restart` ("The sources did not come through. Researching again.") and researches once more with the quotes request (T27, from PR #30): each line is `C|<section>|<text>|<source url>|<exact quote>`, and code keeps a quote as the claim's citation only when the URL is a page that request fetched or a search result it saw, and the quote (20 characters or more) is in that page's text; for a search result, code fetches the page and hands its text to the verifier. Levels and the verifier treat those claims like any other. If the retry proves none of its claims, however many it has, the run ends with the retryable error "The research found no sources this time. Try again in a minute.", counting the cost of both requests.
4. **Evidence levels by code** (`agent/levels.ts`, test-first). Cited, official host and a non-empty quote: `docs`. Cited otherwise: `community`. Uncited: `unverified`. Known community hosts (github.com issues and discussions, reddit, stackoverflow, medium, dev.to, news.ycombinator) are never official. The agent can never produce `tested`. A draft claim with several refs takes the weakest level among them.
5. **Write call** (`agent/write.ts`). Claude Sonnet 5.5, no tools, `output_config.format = zodOutputFormat(bodyOf(DraftClaim))`, input = the claim table as JSON. Check `stop_reason` (refusal, max_tokens). Code maps refs to claims, builds `meta`, validates the whole guide with `Guide.parse`, and sends `guide`.
6. **Verifier** (`agent/verify.ts`, downgrade rule test-first). Re-fetch up to 10 distinct cited URLs with plain `fetch`, strip HTML, look for each quote (exact, then 90% fuzzy; a quote stitched from passages by a search result, at line breaks and "...", is found when every passage of 4 words or more is, in page order, and those passages hold at least two thirds of its words; the model sees only the page text that matched, never the agent's wording; a page the request cap cut off counts as not fetched, so its claims stay `pending`). Redirects are followed only within the cited site or to the guide's official domains. Then one Claude Haiku 5.5 call with structured output returns per claim: `supports` | `partial` | `contradicts` | `unrelated`. Outcomes: supports → `confirmed`; partial or unrelated → level `unverified`, `downgraded`; contradicts → level `unverified`, `disputed`; page did not load or no longer shows the quote → level unchanged, `unreachable` (shown as "could not re-check"). The verifier can never raise a level. Emits `verify` per claim, then `done`.
7. **Cost.** `usage` × the price table in `agent/config.ts`, plus 0.01 USD per search. Model IDs, tool versions and beta headers are pinned in that one file.

The researcher model, the tool-call caps and the latency target we promise are set from the T00 spike in `docs/measurements/t00.md`, not from estimates. The numbers above are the spike's starting values.

Both Sonnet calls send `fallbacks: "default"` with the server-side fallback beta, so a refusal reroutes instead of failing.

**Run events** (`shared/events.ts`, discriminated on `type`): `started`, `composio`, `search`, `read`, `read_failed`, `progress`, `claim`, `not_found`, `guide` (full guide, verify pending), `verify` (`{path, level, verify}`, path is a JSON pointer such as `/body/gotchas/2`), `done` (`{slug, cost_usd, seconds, verified: {n, m}}`), `error` (`{message, retryable}`). Over HTTP each event is one SSE frame: `event: <type>\ndata: <json>\n\n`.

## 7. API and abuse safety

| Route | Behaviour |
|---|---|
| `GET /api/status` | `{ok, generation: "open" | "paused", reason, turnstile_site_key, runs_per_day, runs_left}`. `runs_per_day` is the per-IP limit and `runs_left` what the caller's IP has left today, from the same count as `POST /api/generate`; both are absent while generation is not switched on, and `runs_left` is absent when the count fails. Never the IP or its hash; `cache-control: no-store` |
| `GET /api/guides` | Index rows: slug, app, badge, difficulty of track 1, composio_status, verified share, unreadable (claims that could not be re-checked because their pages could not be read), checked_on |
| `GET /api/guides/:slug` | Guide JSON, or 404 |
| `POST /api/generate` `{query, turnstile}` | Fresh cached guide → 200 `{slug, cached: true}`. Slug running → 409 `{slug}` (client polls the guide route every 5 s). Otherwise checks, then `text/event-stream`. |

Checks, in order: query valid (400) → Turnstile siteverify (403) → cache: a ready guide younger than 30 days, or any hand-checked guide → running row younger than 10 min (409) → per-IP limit: 20 new guides per IP per UTC day (429) → daily spend cap (503). The cap is `DAILY_SPEND_CAP_USD` (default 10; the var can only lower it, and the same goes for `IP_RUNS_PER_DAY`). A run reserves 0.60 USD when it starts and records its real cost when it ends, so parallel runs cannot overshoot. Every refusal has a plain message, and cached guides always load.

D1 tables:

```sql
guides(slug TEXT PRIMARY KEY, json TEXT, badge TEXT, status TEXT /* running|ready|failed */, updated_at TEXT)
runs(id TEXT PRIMARY KEY, slug TEXT, day TEXT, ip_hash TEXT, cost_usd REAL, status TEXT, started_at TEXT, finished_at TEXT)
```

`ip_hash` = SHA-256 of IP plus the `IP_SALT` secret. Limit logic is a pure function over counts (test-first); SQL stays thin. Worker secrets: `TURNSTILE_SECRET`, `IP_SALT`, `RUN_SECRET`, `RUN_FN_URL` (`.dev.vars` locally, `wrangler secret put` in production). The agent run is a Vercel function with `ANTHROPIC_API_KEY`, `RUN_SECRET` and `WORKER_URL` (ADR 0011). Vars: `TURNSTILE_SITE_KEY`, `DAILY_SPEND_CAP_USD`. The Anthropic console limit of 50 USD is the backstop (ADR 0007). A closed tab loses the run; a running row older than 10 min counts as failed.

## 8. Pages

| Path | Content |
|---|---|
| `/` | One input (app name or URL) with Turnstile, the generation status, and the library index with filters by difficulty and Composio status |
| `/g/:slug` | Guide page, permalink |
| `/new?q=` | Live generation: what it searched, which pages it read, the claims found, then the guide, then verifier badges changing |
| `/report` | Verification report |
| `/method` | How guides are made, the evidence levels, the verifier, the limits, and that agents built and checked this (ADR 0009) |

Guide page, top to bottom: app name, **guide badge**, verified share, checked date; the verdict card (difficulty, three stages as a row with times and bands, cost, Composio today and move-when, a track switch when there are several tracks); steps grouped by stage with actor chips; requirements; customer-side approval; gotchas; upcoming changes; blockers; what an agent can do; listing; not found; field notes; sources. Each claim shows its level chip and source links. A pending verify shows as "checking".

UI rules: render all guide text as plain text (never as HTML); link only http(s) URLs from sources; semantic HTML with keyboard access and visible focus; works at 360 px; print stylesheet hides navigation and buttons and prints URLs. `toMarkdown(guide)` and `toAgentBrief(guide)` live in `web/lib/`. The agent brief lists `agent` steps in order and writes "STOP: ask the human to ..." at every `you` or `wait` step.

## 9. Library

- 13 hand-checked guides in `data/guides/<slug>.json`, slug = Composio toolkit slug: `github`, `notion`, `linear`, `shopify`, `xero`, `slack`, `hubspot`, `zoom`, `jira` (Atlassian: Jira and Confluence), `gmail` (Google), `instagram` (Meta: Facebook Login and Instagram), `linkedin`, `twitter` (X). `shared/slug.ts` maps aliases: confluence and atlassian → jira, google → gmail, facebook and meta → instagram, x → twitter. Built from the research, then a hand-check pass that starts with docs/research/claims-to-recheck.md and logs every outcome.
- 87 **agent drafts** (ADR 0012), listed in **priority order** in `data/batch/list.json` (rank, slug, app, composio_status, why). Chosen from composio-toolkits.json for developer demand across categories (CRM, mail, calendar, docs, chat, dev tools, finance, commerce, storage, support, marketing). Every status value appears in the first 20 ranks, so a short batch still covers the most wanted apps and every status.
- The batch runs although the eval failed (ADR 0012, superseding that part of ADR 0003). It runs the list in rank order, most-requested first, through the same agent and verifier as the live site; a failed run is retried once, and a guide that still fails validation is not published. A batch guide never replaces a hand-checked one. Floor: at least 50 guides in the library (hand-checked and agent drafts) before submission; target all 100. Its size comes from the measured cost per guide, never the estimate (section 12).
- The index lists the 13 hand-checked guides first, then the agent drafts under the heading "Agent drafts, not hand-checked", each part by app name, with each draft's **verified share**; then the apps still on "Generate on demand". Every eval run stays published on /report, FAILs included. Apps on the list without a guide still show in the index as "Generate on demand"; the web app reads `data/batch/list.json` at build time and merges it with `GET /api/guides`.

## 10. Evals and the verification report

`eval/run.ts` runs `runGuide` on the 13 apps and compares each generated guide with the hand-checked one, field by field, on track 1:

| Field | Agreement |
|---|---|
| difficulty | exact |
| band of each of the 3 stages | same band or one apart |
| cost_to_unlimited | exact |
| traction_gate, customer_approval | both empty or both non-empty |
| key facts | 5 facts per app in `eval/facts/<slug>.json`; Claude Sonnet 5.5 judges each: stated (every part, in one to three sentences of the guide), partial (a compound fact stated in part; counts as not stated), missing, or contradicted. A fact the judge could not judge after 3 tries is "not judged": it is left out of the score and still counts toward the 65 |

**Pass** (all must hold on one full run): 13 of 13 runs finish with a valid guide; 0 `tested` levels; difficulty exact on at least 10 of 13; stage bands agree on at least 33 of 39 (a stage whose hand-checked band is `unknown` is left out of the score and shown as "no expected value"; the bar is then the scored rows minus 6); at least 46 of 65 key facts stated and at most 2 contradicted (three judge votes per fact; a malformed vote is dropped and the majority of the valid votes wins; a fact needs at least 2 valid votes, otherwise the judge call is retried; a 1-to-1 split counts as missing and as a split vote; split and dropped votes are reported); median verified share at least 70%; median cost at most 0.50 USD; median time to guide on screen at most 90 s (the target set from the T00 spike, `docs/measurements/t00.md`). One failed run in the whole eval run may be retried once, and the report says so. If it fails, fix and rerun, at most twice more (spend cap in section 12).

`/report` reads `data/report.json` (schema in `shared/report.ts`): the headline verdict of the newest run with its note (such as "early round" or "re-judge of <run>"); the eval table per app and field; the Key facts table (stated, partial, missing, contradicted and not judged, per app and in total); the run history ("Earlier runs": every real finished run, newest first, FAILs included); the hand-check log (each re-checked claim: confirmed, corrected with before and after, or could not verify, with source); and the field notes, which are the only source of "Tested by us". `scripts/build-report.ts` builds it from all of `eval/results`, leaving out fake and unfinished runs; a real run the spend cap stopped early is kept, marked "stopped by the spend cap after N of 13 apps", always a FAIL, with the apps it did not run counted as not judged.

## 11. Real setup attempts (ADR 0005)

GitHub (OAuth App), Slack (app in a free developer sandbox) and Google Cloud (OAuth client for Gmail, Testing mode). The owner logs in; an agent drives the browser; the owner pastes the client secret into Composio and the agent never writes a secret anywhere. Each attempt: create the **OAuth app** with the redirect URI the auth config shows, create the auth config, make one **test connection**, time every step, stop before any review submission, then delete the connected account, the auth config and the OAuth app, and confirm deletion. Field notes go to `data/field-notes/<provider>.json` as `{id, date, did, saw, minutes}`, the same shape as `meta.field_notes`. The runbook is `docs/runbooks/setup-attempts.md` (T13).

## 12. Budget

The Anthropic console limit is 100 USD for December (ADR 0007). The owner buys credit in steps, about 25 USD first. Spend order:

| Order | Item | Cap (USD) |
|---|---|---|
| 1 | T00 spike: 3 apps × 2 researcher models | 4 |
| 2 | Evals, at most two full runs | 12 |
| 3 | Red-team, about 20 apps | 8 |
| 4 | End-to-end tests (T21) | 2 |
| 5 | Reserve, never spent by us: keeps the public site alive for reviewers | 10 |
| 6 | Batch of 87 (ADR 0012: runs although the eval failed) | 40 |

- **Credit checkpoint:** the master tells the owner before any step that would take total spend past the credit bought so far, and always before the batch.
- The batch size comes from the measured cost per guide, not the estimate: apps run in list order while the next one fits under 40 USD, failed runs and retries counted; the rest stay "Generate on demand". The batch report gives the success rate, cost and time (docs/measurements/t17.md).
- Each script (eval, red-team, batch) takes a `--max-usd` flag, sums its own measured costs and stops before the next run would cross it. The console usage page is the true total; the master reads it at each checkpoint.

## 13. Risks

1. **Workers Free 10 ms CPU** while parsing a 2-minute stream. T00 measures it. Over the limit: stop and ask the master (paid plan, or move parsing).
2. **Latency over 2 minutes.** Levers in order: fewer tool uses, terser claim lines, effort `low`, Haiku 5.5 as writer.
3. **Writer schema too complex** for structured outputs. T00 compiles it once. Fallback: drop `upcoming` and `listing` into `gotchas`.
4. **JS-only or bot-blocked provider pages.** They become `read_failed` events and not-found entries, and `unreachable` in the verifier.
5. **Time.** Lanes run in parallel and the DO ticket is optional.

## 14. Tickets

The agent briefs and tickets are kept out of the repo for length and are available on request.

| # | Title | Lane | Depends on |
|---|---|---|---|
| T00 | Walking skeleton | - | - |
| T01 | Guide page | A | T00 |
| T02 | Home, library index, live generation view | A | T00 |
| T03 | Report and method pages | A | T00 |
| T04 | Research call, claim parser, evidence levels | B | T00 |
| T05 | Writer call and runGuide | B | T04 |
| T06 | Verifier | B | T00 |
| T07 | Generate API and abuse safety | B | T00 |
| T08 | Seed guides: GitHub, Notion, Linear, Shopify, Xero | C | T00 |
| T09 | Seed guides: Slack, HubSpot, Zoom, Atlassian | C | T00 |
| T10 | Seed guides: Google, Meta, LinkedIn, X | C | T00 |
| T11 | Pick the batch of 87 | C | T00 |
| T12 | Eval harness and report data | C | T00 |
| T13 | Setup-attempt runbook and field notes | D | T00 |
| T14 | Fold field notes into guides, verify hand-checked guides | C | T06, T08, T09, T10, T13 |
| T15 | Production deploy | - | T01-T07 |
| T16 | Eval gate | - | T05, T06, T08-T12, T14, T15 |
| T17 | Batch generation | - | T16 run (ADR 0012: not its pass) |
| T18 | Red-team the live flow | D | T15 |
| T19 | README and demo script | - | T17, T18 |
| T20 | Durable Object (optional) | B | T15 and a measured lost run |
| T21 | End-to-end browser tests on the deployed site | - | T15, T17 |
| T22 | Fresh-clone test | - | T19 |
| T23 | Final check (master) | - | T16-T19, T21, T22 |

## 15. Quality bar

Nothing is called done until every check below passes. The master runs T23 and reports the results as this one table:

| Check | How it is run | Result | Evidence |
|---|---|---|---|
| Every PR: typecheck, unit tests, build | `npm run typecheck`, `npm test`, `npm run build`. Unit tests cover the schema, claim parsing, the verifier's downgrade rule, the per-IP limit and the daily cap | | PR links |
| Every PR: code review | The master reviews each PR before merge | | PR links |
| End-to-end on the deployed site | T21: library, guide page, Copy as Markdown, Copy agent brief, live generation, verifier badges changing, cap-reached message | | T21 report |
| Mobile and keyboard on the guide page | T21: 360 px viewport with the verdict fully visible, keyboard-only pass | | T21 report |
| Red-team, about 20 unfamiliar apps | T18: obscure apps, a site with no OAuth, a misspelled name, a bare URL. Pass: no crash; no invented facts (unknowns say NOT FOUND); first progress within 5 s; finishes within the measured target; every cited link opens (by script) | | `docs/redteam.md` |
| Verification report with real numbers | `/report` on the live site shows the T16 run, not sample data | | live URL |
| Fresh clone | T22: a new worker follows only the README and gets the site running locally | | `docs/fresh-clone.md` |
| Secret scan of the full history | `bash scripts/secret-scan.sh --history` before the repo goes public | | command output |
