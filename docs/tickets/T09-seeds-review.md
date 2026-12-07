# T09: Hand-checked guides: Slack, HubSpot, Zoom, Atlassian (Jira, Confluence)

**Lane:** C (data). **Depends on:** T00. **Branch:** `t09-seeds-review`.

## Goal

Turn the research into 4 hand-checked guide files and check them against live sources, starting with docs/research/claims-to-recheck.md. Log every outcome, so the verification report can say what we confirmed, corrected and could not verify.

## Read first

docs/spec.md sections 4, 5, 9, 10; docs/adr/0001, 0002, 0004, 0010; GLOSSARY.md; docs/research/providers-review.md (the sections for these apps, their schema feedback and re-check list); docs/research/composio-auth.md; docs/research/claims-to-recheck.md; `data/guides/github.json` as the model to follow; `shared/guide.ts`.

## May touch

`data/guides/slack.json`, `data/handcheck/slack.json`, `eval/facts/slack.json`; `data/guides/hubspot.json`, `data/handcheck/hubspot.json`, `eval/facts/hubspot.json`; `data/guides/zoom.json`, `data/handcheck/zoom.json`, `eval/facts/zoom.json`; `data/guides/jira.json`, `data/handcheck/jira.json`, `eval/facts/jira.json`.

## Consumes

`Guide` schema, `composioStatus`, `data/data.test.ts` (validates your files).

## Provides

4 guides that pass `Guide`; one hand-check log per app (array of `{claim, outcome: "confirmed" | "corrected" | "could_not_verify", before, after, source, quote, date}`, shape in `shared/report.ts`); five key facts per app for the evals (`{fact, why_it_matters, source}`).

## Tests to write first

`data/data.test.ts` from T00 already validates guides. Add nothing to it; make your files pass it. Also check by hand that `meta.composio_status` equals `composioStatus(toolkit)`.

## Work

For each app:
1. Write the guide from the research. Guide slug = Composio toolkit slug (spec section 9). Track 1 = the scopes Composio requests by default. Fill every section; unknowns go to `meta.not_found` with the URLs checked. Keep text short: decisions, times, costs, blockers, who does each step. No click-by-click text (ADR 0001); link out.
2. Hand-check pass: for every claim listed for this app in claims-to-recheck.md, and for every `docs` claim on the verdict card (difficulty, stage times, cost, Composio box), open the source today and find the quote. Record the outcome in `data/handcheck/<slug>.json`. Correct or downgrade the guide when the source no longer says it. If a page will not load for you, mark `could_not_verify`; do not keep a level you could not check.
3. Levels: `docs` needs a quote; `community` needs a link and says how many independent reports; anything else is `unverified`. No `tested` here (T14 adds field notes).
4. Write `eval/facts/<slug>.json`: the five facts a developer most needs, each one a sentence a judge can look for.
Notes: Slack's limited stage is unlisted public distribution with the history-read cap and the terms on commercial use; unlimited is the Marketplace after 10 active installs (`traction_gate`); the existing-installs contradiction is an `unverified` gotcha; the Composio box must say Composio's Standard managed app is Slack-approved, so your own unlisted app can be worse. HubSpot: 25 installs behind "I accept the risk"; 3 unaffiliated accounts as traction; the managed app is awaiting HubSpot approval. Zoom: the redirect domain must be verified as yours and a Composio user cannot verify backend.composio.dev. Atlassian: sharing needs no review; the personal-data declaration is the real gate.

## Done when (evidence)

- `npm test` passes (`data/data.test.ts` covers your files).
- `npm run load:local` then `/g/<slug>` renders for each app (one screenshot each, top of page).
- PR body: per app, counts of claims by level and hand-check outcomes, and every correction in one line each.

## Skills to load

mattpocock-skills:domain-modeling (glossary words), humanizer:humanizer (for claim text). Use WebFetch or curl to re-open sources.

## Must not

Invent a quote or a time. Mark anything `tested`. Edit other apps' files, `shared/` or the schema (if the schema cannot hold something, write it in the PR and ask the master). Copy provider walkthrough text.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t09-seeds-review` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
