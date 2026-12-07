# T11: Pick the batch of 87

**Lane:** C (data). **Depends on:** T00. **Branch:** `t11-batch-list`.

## Goal

A priority-ordered list of 87 apps for the agent-generated part of the library, so that a short batch still covers the most wanted apps and every Composio status.

## Read first

docs/spec.md sections 5, 9, 12; docs/adr/0003; docs/research/composio-toolkits.json; `shared/composio.ts`.

## May touch

`data/batch/list.json`, `data/batch/list.test.ts`.

## Provides

`data/batch/list.json`: array of `{rank, slug, app, composio_status, why}`, rank 1 = generate first.

## Tests to write first

Test-first `data/batch/list.test.ts`: exactly 87 entries; ranks 1..87 in order; slugs unique and present in composio-toolkits.json; none of the 13 hand-checked slugs; `composio_status` equals `composioStatus(slug)`; every status value except `not_in_composio` appears in ranks 1-20; at least 10 each of `managed`, `managed_caveat` or `own_app_needed` overall and at least 5 `no_app`. If there are not 10 `managed_caveat` toolkits, count `managed_caveat` and `managed` together and say so in the PR.

## Work

Choose by developer demand for agent builders: mail, calendar, docs and drives, chat, CRM, dev tools, project management, finance and billing, commerce, support, marketing, analytics, storage. Prefer well-known apps over obscure ones. `why` is one short line ("most used calendar after Google").

## Done when (evidence)

- `npm test` passes.
- PR body: the top 20 with statuses, and counts per status and per category.

## Skills to load

mattpocock-skills:tdd.

## Must not

Pick a toolkit that is not OAuth (they are all OAuth in the JSON; keep it that way). Generate any guide here.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t11-batch-list` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
