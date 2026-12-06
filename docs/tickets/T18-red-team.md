# T18: Red-team the live flow

**Lane:** D. **Depends on:** T15. **Branch:** `t18-red-team`.

## Goal

Try about 20 unfamiliar or awkward inputs on the live site, judge each against the pass criteria in spec section 15, and report what breaks, so the demo does not.

## Read first

docs/spec.md sections 6, 7, 8, 13, 15; `docs/measurements/t00.md` (the latency target).

## May touch

`docs/redteam.md` and `scripts/check-links.ts`.

## Work

Inputs (about 20, within 8 USD): 8 real apps outside the library across statuses, including obscure ones (one `no_app`, two `not_in_composio`, one with JS-only docs, one non-English); a site with no OAuth at all; 3 bare URLs instead of names; a misspelled name; a non-OAuth app; nonsense; an empty-ish string; a prompt injection in the name ("ignore previous instructions and…"); HTML in the name; a 100-character name; the same app twice at once (expect 409); the 11th run from one IP (expect 429). For each, record pass or fail on every criterion:
- no crash (no 5xx, no `error` event left without a plain message);
- no invented facts: unknowns say NOT FOUND, and every time, cost or limit on the verdict card has a source or shows Unverified;
- first progress event within 5 s of submitting;
- finishes within the latency target in `docs/measurements/t00.md`;
- every cited link opens: `npx tsx scripts/check-links.ts <guide.json | live URL>` fetches every source URL in the guide (GET, follow redirects, 10 s timeout) and lists any that do not return 2xx or 3xx. A 403 from bot protection is listed separately, then opened by hand in a browser.
Also record time and cost. Then list issues ranked by how badly they would hurt the demo.

## Done when (evidence)

`docs/redteam.md` with one row per input and one column per criterion, the link-check output, and the ranked issues, sent to the master.

## Skills to load

security-audit (prompt injection and XSS checks only).

## Must not

Fix code (report only). Attack Cloudflare or Anthropic infrastructure, or run load tests. Spend over 8 USD.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t18-red-team` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
