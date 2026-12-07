# T12: Eval harness and report data

**Lane:** C (data). **Depends on:** T00. **Branch:** `t12-eval-harness`.

## Goal

Code that runs the live agent on the 13 hand-checked apps, compares field by field, judges key facts, decides pass or fail exactly as spec section 10 says, and builds `data/report.json` for the report page.

## Read first

docs/spec.md sections 10, 12; `shared/report.ts`; `shared/guide.ts`; `agent/run.ts` (signature).

## May touch

`eval/` (except `eval/facts/`, written by T08-T10), `scripts/build-report.ts`, `data/report.json`.

## Consumes

`runGuide` (stub until T05), `data/guides/*.json`, `eval/facts/*.json`, `data/handcheck/*.json`, `data/field-notes/*.json`.

## Provides

`eval/run.ts [--apps a,b] [--max-usd 6] [--fake]` writing `eval/results/<date>.json`; `scripts/build-report.ts` writing `data/report.json` from the latest results, the hand-check logs and field notes.

## Tests to write first

Test-first `eval/compare.test.ts`: difficulty exact; bands same or adjacent = agree, two apart = disagree, `unknown` = disagree; `not_applicable` only matches itself; cost exact; traction and customer approval as both-empty-or-both-not; the pass function over a crafted result set flips on each threshold in spec section 10 (10 of 13, 33 of 39, 46 of 65, at most 2 contradicted, median verified share 70%, median cost 0.50, median time within the target in `docs/measurements/t00.md` (150 s until set), 13 valid, 0 `tested`).

## Work

1. `eval/run.ts` runs apps one at a time with a sink that records timings, stops before `--max-usd` would be crossed, retries a failed app once.
2. Key-fact judge: one Claude Haiku 5.5 structured-output call per app: for each fact, `stated | missing | contradicted` and the guide sentence it matched.
3. `--fake` uses the hand-checked guides as the "generated" ones (everything agrees) so the harness and report work before T05.
4. `scripts/build-report.ts` validates its output with `Report`.

## Done when (evidence)

- `npm test` passes.
- `npx tsx eval/run.ts --fake` then `npx tsx scripts/build-report.ts` → `data/report.json` valid; paste the pass table.

## Skills to load

claude-api (structured outputs, Haiku), mattpocock-skills:tdd.

## Must not

Run the real agent here (that is T16). Change the pass thresholds. Edit `eval/facts/`.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t12-eval-harness` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
