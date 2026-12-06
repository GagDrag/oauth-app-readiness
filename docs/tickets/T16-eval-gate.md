# T16: Eval gate

**Lane:** none. **Depends on:** T05, T06, T08-T12, T14 merged. **Branch:** `t16-eval-gate`.

## Goal

Run the live agent against the 13 hand-checked guides, decide pass or fail exactly as spec section 10 defines it, publish the result on `/report`, and say whether the batch may run and at what measured cost per guide.

## Read first

docs/spec.md sections 10, 12; `eval/`; docs/measurements/.

## May touch

`eval/results/`, `data/report.json`, `agent/prompts/` (prompt fixes only, between runs), `docs/measurements/t16.md`.

## Work

1. `npx tsx --env-file=.dev.vars eval/run.ts --max-usd 6`. Read every disagreement and contradiction yourself.
2. If it fails: fix prompts only (no code changes; anything else goes to the master), then one more full run. Two full runs at most, 12 USD in all (spec section 12).
3. `npx tsx scripts/build-report.ts`, `npm run deploy`.
4. Write `docs/measurements/t16.md`: pass or fail per criterion, median and p90 cost per guide, median time to guide, the five worst disagreements and why.

## Done when (evidence)

Paste the pass table and the cost line. `/report` on the live site shows the run.

## Skills to load

claude-api, mattpocock-skills:diagnosing-bugs if a run misbehaves.

## Must not

Change thresholds, the facts files or hand-checked guides to make the agent pass. Spend over 12 USD. Start the batch.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t16-eval-gate` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
