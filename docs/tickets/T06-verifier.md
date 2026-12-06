# T06: Verifier

**Lane:** B (agent). **Depends on:** T00. **Branch:** `t06-verifier`.

## Goal

The second pass that re-fetches each cited page, checks the quote is there, asks Claude Haiku 5.5 whether the page supports the claim, and can only downgrade (ADR 0004). Also a script to run it over hand-checked guides.

## Read first

docs/spec.md sections 4, 6; docs/research/agent-design.md section 6; docs/adr/0004; `shared/guide.ts`.

## May touch

`agent/verify.ts` (replace the stub body, keep the signature), `agent/html.ts`, `agent/prompts/verify.md`, their tests, `scripts/verify-guide.ts`.

## Consumes

`Guide`, `RunEvent`, pins in `agent/config.ts`. `pages` (url → text) from research, used before re-fetching.

## Provides

`verifyGuide(guide, pages, sink, deps) => Promise<Guide>` emitting one `verify` event per checked claim (JSON pointer path). `applyVerdict(claim, outcome) => Claim`. `scripts/verify-guide.ts <file> [--write]`.

## Tests to write first

Test-first:
- `agent/verify.test.ts` (downgrade rule): supports → `confirmed`, level unchanged; partial and unrelated → `unverified` + `downgraded`; contradicts → `unverified` + `disputed`; unreachable → level unchanged + `unreachable`; for every level and every outcome the result's level rank is never higher than the input's; `tested` claims are skipped; claims without http(s) sources stay `no_source`.
- `agent/html.test.ts`: strips tags, scripts and styles, decodes entities, collapses whitespace.
- Quote match: exact; whitespace and case differences; 90% fuzzy match passes, 80% fails.

## Work

1. Collect claims with http(s) sources; dedupe URLs; at most 10 URLs; take text from `pages` first, else `fetch` with an 8 s timeout and a plain user agent naming the site (no personal details).
2. Quote check in code. Then one Haiku 5.5 call with structured output (`supports | partial | contradicts | unrelated` plus a one-line reason per claim), input = page excerpt of about 1,500 characters around each quote plus the claim text. A claim whose quote is not on the page goes to Haiku with the excerpt it has and the note "quote not found".
3. `scripts/verify-guide.ts` runs over a guide JSON file (used by T14 on the 13 hand-checked guides).

## Done when (evidence)

- `npm test` passes offline.
- `scripts/verify-guide.ts data/guides/github.json` output pasted: counts per outcome, cost (should be under 0.02 USD), time.

## Skills to load

claude-api (structured outputs), mattpocock-skills:tdd.

## Must not

Upgrade any level, ever. Delete claims. Fetch more than 10 URLs per guide. Edit files outside the list.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t06-verifier` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
