# T17: Batch generation

**Lane:** none. **Depends on:** T16 passed (since ADR 0012: T16 run; the owner decided on 2026-12-07 that the batch runs although the eval failed); the master confirms the console limit and what is left. **Branch:** `t17-batch`.

## Goal

Generate agent guides in `data/batch/list.json` order within the budget in spec section 12, load them into D1, and spot-check five.

## Read first

docs/spec.md sections 9, 12; docs/adr/0003; docs/measurements/t16.md.

## May touch

`scripts/batch.ts`, `data/batch/guides/`, `data/handcheck/batch-spotcheck.json`, `docs/measurements/t17.md`.

## Work

1. `scripts/batch.ts --max-usd <N>`: N comes from the master (default limit 50 USD: about 19; limit 100: 40). Runs `runGuide` in rank order, writes `data/batch/guides/<slug>.json`, skips existing files, stops before the next app would cross N at the measured median cost, never retries more than once.
2. `npm run load:remote`. Apps not generated stay "Generate on demand" in the index.
3. Spot-check 5 guides from different statuses against their sources; log outcomes. Fix nothing in agent guides by hand: they stay agent-generated.

## Done when (evidence)

Paste: number generated, total cost, median cost, any failures; the live index count; the spot-check table.

## Skills to load

claude-api.

## Must not

Run before T16 passes (superseded by ADR 0012: run on the master's "go"). Cross the cap. Edit agent-generated guides by hand.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t17-batch` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
