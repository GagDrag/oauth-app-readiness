# T02: Home, library index and live generation view

**Lane:** A (UI). **Depends on:** T00 (uses T01's GuideView when merged; T00's plain one before). **Branch:** `t02-home-and-live-view`.

## Goal

The home page with one input and the library index, and the live generation view where a reviewer watches the agent search, read, find claims, write the guide and then see verifier badges change.

## Read first

docs/spec.md sections 6, 7, 8, 9; docs/adr/0004 (pending state must be visible), 0007; `shared/events.ts`; `shared/fixtures/run-events.sample.jsonl`.

## May touch

`web/home/` and `web/live/` only.

## Consumes

`GET /api/status`, `GET /api/guides`, `POST /api/generate` (T00 stub streams the fixture; T07 makes it real), `RunEvent` and `parseSse` from `shared/events.ts`, `GuideView`, `data/batch/list.json` at build time.

## Tests to write first

- `web/live/applyEvent.test.ts` (test-first): a reducer `applyEvent(state, event)` that, fed the whole fixture, ends with the guide present, every `verify` applied at its JSON pointer path, and a timeline of searches, reads, failed reads and claims in arrival order.
- `web/home/index.test.ts`: filtering by difficulty and by Composio status; list.json entries with no guide appear as "Generate on demand".

## Work

1. Home: input (app name or URL, max 100 characters) with a Turnstile widget in managed mode using `turnstile_site_key` from `/api/status`. If generation is paused, show the reason before the user types. A cached hit navigates to `/g/:slug`.
2. Library index: one table or card grid of all guides with app, guide badge, difficulty, Composio status, verified share; two filters (difficulty, Composio status); list.json entries without a guide show "Generate on demand" and start a run.
3. Live view `/new?q=`: POST with `fetch` and read the body stream (not EventSource). Show: Composio match at once; a timeline "Searching: …", "Reading: …", "Could not read: … (code)", progress notes; claims as they arrive with their section; then the guide through `GuideView`, with claims marked "checking" until their `verify` event; then the final counts and the permalink.
4. Errors: 400, 403, 409 (show "Someone is generating this guide now" and poll `/api/guides/:slug` every 5 s), 429, 503 and `error` events each get a plain message. Cached guides keep loading.
5. Announce progress politely to screen readers (`aria-live="polite"`) without flooding.

## Done when (evidence)

- `npm test` passes.
- `npm run dev`: screen recording or 3 screenshots of `/new?q=slack` against the stub (timeline, guide, verified counts).
- Screenshot of the home page with a filter applied.
- With `DAILY_SPEND_CAP_USD=0` after T07 merges, or a faked 503 before, screenshot of the paused message.

## Skills to load

modern-web-guidance:modern-web-guidance (first), mattpocock-skills:tdd, cloudflare:turnstile-spin (widget side only).

## Must not

Edit `web/guide/` (ask T01's builder via the master for changes), `shared/` or `worker/`. Render event text as HTML. Use localStorage or build a history feature.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t02-home-and-live-view` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
