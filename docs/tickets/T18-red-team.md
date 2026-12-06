# T18: Red-team the live flow

**Lane:** D. **Depends on:** T15. **Branch:** `t18-red-team`.

## Goal

Try about 20 unfamiliar or awkward inputs on the live site and report what breaks, so the demo does not.

## Read first

docs/spec.md sections 6, 7, 8, 13.

## May touch

`docs/redteam.md` only.

## Work

Inputs (about 20, within 8 USD): 8 real apps outside the library across statuses (one `no_app`, two `not_in_composio`, one with JS-only docs, one non-English); 3 URLs instead of names; a misspelling; a non-OAuth app; nonsense; an empty-ish string; a prompt injection in the name ("ignore previous instructions and…"); HTML in the name; a 100-character name; the same app twice at once (expect 409); the 11th run from one IP (expect 429). For each: outcome, time, cost, and whether the guide states unknowns honestly or invents numbers without sources. List issues ranked by how badly they would hurt the demo.

## Done when (evidence)

`docs/redteam.md` with the table and the ranked issues, sent to the master.

## Skills to load

security-audit (prompt injection and XSS checks only).

## Must not

Fix code (report only). Attack Cloudflare or Anthropic infrastructure, or run load tests. Spend over 8 USD.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t18-red-team` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
