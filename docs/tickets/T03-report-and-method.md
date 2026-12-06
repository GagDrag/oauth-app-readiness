# T03: Verification report and method pages

**Lane:** A (UI). **Depends on:** T00. **Branch:** `t03-report-and-method`.

## Goal

Show what we tested, corrected and could not verify, and how the live agent scored against the 13 hand-checked guides; and explain the method in one short page.

## Read first

docs/spec.md sections 6, 10, 11; docs/adr/0003, 0004, 0005, 0009; `shared/report.ts`; `data/report.json` (sample from T00).

## May touch

`web/report/` and `web/method/` only.

## Consumes

`data/report.json` imported at build time and parsed with `Report`.

## Tests to write first

`web/report/summary.test.ts`: from the sample report, compute pass or fail per criterion of spec section 10 and agreement per field.

## Work

1. `/report`: a headline (pass or fail, run date, cost); a table of apps × fields with agree / partial / disagree in words and symbols; the hand-check log grouped by outcome (confirmed, corrected with before and after, could not verify, tested), each with its source link; links to each hand-checked guide.
2. `/method`: about 400 words: what a guide is and is not (ADR 0001), the three stages, the four evidence levels and who may give each, the verifier and why it only downgrades, the limits on the public site and why (ADR 0007), and that agents researched, built and checked this under one master, with a link to docs/agents/ in the repo (ADR 0009).
3. Run the method page prose through the humanizer skill.

## Done when (evidence)

- `npm test` passes.
- Screenshots of `/report` (sample data) and `/method` at 1280 px.

## Skills to load

modern-web-guidance:modern-web-guidance, humanizer:humanizer, mattpocock-skills:tdd.

## Must not

Invent report numbers: the page shows only what `data/report.json` holds. Edit any path outside the two folders.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t03-report-and-method` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
