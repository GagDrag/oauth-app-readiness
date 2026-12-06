# T23: Final check

**Lane:** master. **Depends on:** T16, T17, T18, T19, T21, T22. **Branch:** `t23-final-check`.

## Goal

Fill the quality table in spec section 15 with real results and evidence links, so nothing is called done until every check passes; then, with the owner's OK, make the repo public (ADR 0008).

## Read first

docs/spec.md section 15; docs/adr/0008, 0009; every report the checks produced.

## May touch

`docs/quality.md` (the filled table).

## Work

1. For each row of the table: run the check, or open the evidence of the ticket that ran it, and write pass or fail with a link. Rerun `npm run e2e` against the live URL on the final deploy.
2. Every PR: confirm each merged PR shows typecheck, unit tests and build passing and a review.
3. `bash scripts/secret-scan.sh --history`: scans every commit, not only the current files. Any hit stops the release until the owner decides how to clean the history.
4. Report the table to the owner. Only with the owner's explicit OK: make GagDrag/oauth-app-readiness public, then open the live URL and the repo logged out.

## Done when (evidence)

`docs/quality.md` with every row passing; the `--history` output; the owner's OK quoted before the repo went public.

## Skills to load

code-review, security-audit (history scan review only).

## Must not

Mark a row passing without evidence. Make the repo public without the owner's explicit OK or with a failing row.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t23-final-check` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
