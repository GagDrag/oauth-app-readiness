# T01: Guide page

**Lane:** A (UI). **Depends on:** T00. **Branch:** `t01-guide-page`.

## Goal

The guide page a developer can read in five seconds and share: verdict card on top, then every section with evidence chips, Copy as Markdown, Copy agent brief and a print stylesheet. The verdict card at the top must be fully visible without scrolling at 360 × 640 and at 1280 × 720, however many tracks, stages or claims the guide has; all detail sits below it. The same `GuideView` renders hand-checked and agent-generated guides, and the live view (T02) reuses it.

## Read first

docs/spec.md sections 1, 4, 8; docs/adr/0001, 0002, 0004, 0006, 0010; GLOSSARY.md; `data/guides/github.json`; `shared/guide.ts`.

## May touch

`web/guide/` and `web/lib/` only.

## Consumes

`Guide` type and `verifiedShare` from `shared/guide.ts`; `GET /api/guides/:slug`.

## Provides

`web/guide/GuideView.tsx` with the same props `{guide: Guide}` (T02 depends on this; do not change it). `web/lib/markdown.ts`: `toMarkdown(guide)`. `web/lib/brief.ts`: `toAgentBrief(guide)`. `web/guide/print.css`.

## Tests to write first

- `web/lib/brief.test.ts`: for the GitHub seed, the brief lists `agent` steps in order, writes "STOP: ask the human to <step>" at each `you` step and "STOP: wait for <step>" at each `wait` step, and names the redirect-URI rule (copy what the auth config shows).
- `web/lib/markdown.test.ts`: output contains the verdict, all three stages with times, every claim text with its level label, and every source URL.

## Work

1. Verdict card: app, the `summary` sentence, **guide badge**, verified share ("N of M claims confirmed"), checked date; difficulty in words; the three stages as one row (Your own account / Limited outside use / Unlimited use) each with time text and band, `not_applicable` shown as "no such stage"; cost line; Composio box: status label from spec section 5, "Today", "Move when", own app vs managed, and the fixed sentence that moving to your own OAuth app makes every user reconnect. A track switch when there is more than one track.
Keep the card short by design: one track at a time, short fields only, long texts clamped with the full text in the detail below. Build a stress fixture `web/guide/fixtures/long.json` (4 tracks, long texts, many claims) to prove it.
2. Sections in spec section 8 order. Steps grouped by stage, each with an actor chip (Agent can do / You must do / Wait) and time.
3. Claim rendering: text as plain text, a level chip (Tested by us / Docs say / Community reports / Unverified), source links (http(s) and `#fn-` anchors only), the quote on expand, a verify state (checking / confirmed / downgraded / disputed / could not re-check).
4. Buttons: Copy as Markdown, Copy agent brief (Clipboard API, with a visible "Copied" message), Print.
5. Print stylesheet: hides nav and buttons, expands quotes, prints link URLs.
6. Accessible: headings in order, chips have text not colour alone, keyboard focus visible, works at 360 px.

## Done when (evidence)

- `npm test` passes including the two new suites.
- `npm run dev`: screenshots at 360 × 640 and 1280 × 720 of `/g/github` and of the stress fixture, each showing the whole verdict card above the fold.
- Paste the output of Copy agent brief for GitHub.
- Browser print preview screenshot (PDF) of `/g/github`.

## Skills to load

modern-web-guidance:modern-web-guidance (first), mattpocock-skills:tdd. Context7 for React Router.

## Must not

Render any guide text as HTML (`dangerouslySetInnerHTML` is banned). Link to URLs that are not http(s) or `#fn-`. Copy walkthrough text into the page. Edit `shared/`, `web/home/`, `web/live/`, `web/report/` or `web/method/`. Add a UI component library.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t01-guide-page` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
