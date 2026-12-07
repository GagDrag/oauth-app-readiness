# T22: Fresh-clone test

**Lane:** none. **Depends on:** T19. **Branch:** `t22-fresh-clone`.

## Goal

Prove the README is enough: a worker who has not seen this repo follows only the README and gets the site running locally.

## Read first

README.md only. Do not read docs/spec.md, the tickets or the code before you finish; that is the point of the test.

## May touch

`docs/fresh-clone.md` only.

## Work

1. Clone the repo into a new empty folder outside the current worktree.
2. Follow the README step by step, exactly as written. Use your own `.dev.vars` values where it asks (Turnstile test keys are fine; the Anthropic key is optional unless the README says live generation needs it).
3. Success: `npm test` passes, `npm run dev` serves the site, the library lists the hand-checked guides and `/g/github` renders.
4. Log every step in `docs/fresh-clone.md`: command, what happened, minutes, and every place the README was wrong, missing or unclear, with the fix you would make.

## Done when (evidence)

`docs/fresh-clone.md` with the log and a pass or fail line. Fixes to the README go to the master as a list; do not edit the README.

## Skills to load

run.

## Must not

Use knowledge from outside the README. Edit README.md or any code. Commit a `.dev.vars`.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t22-fresh-clone` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
