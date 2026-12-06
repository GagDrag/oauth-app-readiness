# T14: Fold field notes into guides and verify the hand-checked guides

**Lane:** C (data). **Depends on:** T06, T08, T09, T10, T13. **Branch:** `t14-fold-field-notes`.

## Goal

Add the field notes to the GitHub, Slack and Gmail guides, raise the claims they prove to "Tested by us", and run the verifier over all 13 hand-checked guides so each shows a verified share.

## Read first

docs/spec.md sections 4, 11; docs/adr/0004; `data/field-notes/`; `scripts/verify-guide.ts`.

## May touch

`data/guides/*.json`, `data/handcheck/*.json`.

## Work

1. Copy each provider's field notes into `meta.field_notes`. For each claim a note proves (for example "Clock 1 took 12 minutes", "the auth config showed the v3 redirect URI", "the unverified screen appears"), set level `tested` and add the source `#fn-<id>`; add new claims where the notes show something the guide lacked; correct claims the notes contradict, and log each change in `data/handcheck/<slug>.json` with outcome `tested` or `corrected`.
2. Run `npx tsx scripts/verify-guide.ts data/guides/<slug>.json --write` for all 13; review every `downgraded` or `disputed` claim by hand: fix the guide if the verifier is right, and note in the PR where it is wrong (the level stays downgraded either way).

## Done when (evidence)

- `npm test` passes.
- PR body: tested claims added per guide; verified share per guide ("N of M"); total verifier cost.

## Skills to load

humanizer:humanizer for new claim text.

## Must not

Mark anything `tested` that no field note shows. Undo a verifier downgrade by editing `verify` by hand.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t14-fold-field-notes` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
