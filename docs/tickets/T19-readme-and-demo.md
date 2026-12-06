# T19: README and demo script

**Lane:** none. **Depends on:** T17, T18. **Branch:** `t19-readme-and-demo`.

## Goal

The short README the brief asks for (setup, key decisions, limitations, plus how agents were used, ADR 0009) and a five-minute demo script.

## Read first

docs/TASK.md "Must ship"; docs/problem.md; docs/adr/ (all); docs/spec.md; docs/measurements/; docs/redteam.md; `data/report.json`.

## May touch

`README.md`, `docs/demo.md`.

## Work

1. README: what it is in two sentences and the live link; setup (clone, `npm ci`, copy `.dev.vars.example`, `wrangler d1` steps, `npm run dev`, how to run evals); key decisions as one line each linking to the ADRs; limitations stated plainly (closed tab loses a run, 10 USD daily cap, Free-plan CPU, agent guides are only as good as the verifier, what we could not verify); how agents researched, built and checked it (master, workers, what the master checked by hand), linking docs/agents/.
2. Demo script: GitHub (minutes, customer-side approval) vs Slack (your own app can be worse) vs Gmail (two tracks, CASA) in under two minutes; live generation of an app the reviewer names; the report page; Copy agent brief.
3. Pass both through the humanizer skill.

## Done when (evidence)

README and demo merged; `bash scripts/secret-scan.sh` clean; a checklist in the PR for the owner: repo public (owner's OK, ADR 0008), submit the form.

## Skills to load

humanizer:humanizer, mattpocock-skills:pr for the PR body.

## Must not

Make the repo public or submit the form. Claim numbers that are not in the measurements or the report.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t19-readme-and-demo` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
