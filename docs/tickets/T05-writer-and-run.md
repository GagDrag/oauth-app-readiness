# T05: Writer call and runGuide

**Lane:** B (agent). **Depends on:** T04. **Branch:** `t05-writer-and-run`.

## Goal

Call 2 plus assembly: turn the claim table into a schema-valid guide, map claim refs to evidenced claims in code, build meta, run the verifier, and expose it all as `runGuide(query, sink, deps)`, which the Worker, evals and batch call unchanged.

## Read first

docs/spec.md sections 4, 6; docs/research/agent-design.md sections 3, 5; `shared/guide.ts`; `agent/research.ts`.

## May touch

`agent/write.ts`, `agent/assemble.ts`, `agent/run.ts` (replace the stub body, keep the signature), `agent/prompts/write.md`, their tests, `scripts/run-guide.ts`, `docs/measurements/t05.md`.

## Consumes

`research` (T04), `verifyGuide` (T00 stub, T06 real), `GuideDraft`, `Guide`, `composioStatus`, `normalise`.

## Provides

The real `runGuide`. Events in the order of spec section 6.

## Tests to write first

Test-first:
- `agent/assemble.test.ts`: refs map to claims with text from the draft and sources and quotes from the research claims; a draft claim with several refs takes the weakest level; an unknown ref is dropped and, if none remain, the claim becomes `unverified` with `no_source`; NOTFOUND lines become `meta.not_found`; meta has badge `agent_generated`, today's date, Composio status from code; the result passes `Guide.parse`; no `tested` level is possible.
- `agent/write.test.ts` (agent output parsing and validation): `stop_reason` `refusal` → `error` event, retryable false; `max_tokens` → one retry with a higher limit, then `error`; a parsed body that fails `Guide` validation → `error` with the Zod message logged (not shown to users).

## Work

1. Writer: Claude Sonnet 5.5, no tools, effort `medium`, `output_config.format = zodOutputFormat(GuideDraft)` via `messages.parse` (stream if `max_tokens` is large), server-side fallback `"default"`. Input: the claim table as JSON in the user message. Prompt (`agent/prompts/write.md`): every statement cites refs; no refs means the statement is a guess and will show as Unverified; stage times must come from claims or say "unknown"; track 1 = Composio's default scopes; copy-the-redirect-URI rule; never copy walkthrough text.
2. `runGuide`: normalise → `started`, `composio` → research → write → assemble → `guide` → `verifyGuide` → `done` with cost, seconds and verified counts. Any thrown error → one `error` event, then rethrow.
3. `scripts/run-guide.ts <app> [--out file]` runs it in Node and prints events. Run Slack, Gmail and Shopify; record cost per guide, time to `guide` event and total time in `docs/measurements/t05.md`. Spend at most 3 USD.

## Done when (evidence)

- `npm test` passes offline.
- `docs/measurements/t05.md` with the three runs; the three guide JSON files attached to the PR (not committed) and each passes `Guide.parse`.

## Skills to load

claude-api (structured outputs and `zodOutputFormat`), mattpocock-skills:tdd, mattpocock-skills:codebase-design.

## Must not

Change `runGuide`'s signature or the event shapes. Let the model set levels or dates. Add a second agent framework. Spend more than 3 USD.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t05-writer-and-run` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
