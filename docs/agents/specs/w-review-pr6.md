# Review pull request #6 (hand-checked guides: Google (Gmail), Meta (Instagram), LinkedIn, X)

You are an independent checker for the repo GagDrag/oauth-app-readiness, in the worktree of the branch t10-seeds-hard. Review pull request #6. It adds data, not code: four guide files, their hand-check logs and eval facts. You did not write them: your job is to find claims that are wrong, overstated or badly labelled. The product is graded on "sound judgment about evidence", so a wrong "Docs say" label is the worst defect.

Read first: docs/spec.md sections 4, 5, 9, 10; docs/adr/0001, 0002, 0004, 0010; GLOSSARY.md; docs/research/master-rulings.md; docs/research/claims-recheck-results.md; the T10 ticket in docs/tickets/. Run git fetch first; main already holds the T00 skeleton, so read the diff with git diff origin/main...HEAD (only commit 8b5f07d is this work).

Check, per guide:
1. Evidence: pick at least 10 claims labelled "docs" per guide, weighted to the verdict card (difficulty, the three stages and their times, cost, the Composio box) and to anything surprising. Open each source URL today and confirm the quote is on the page and really supports the claim text. Report every miss with the claim's JSON path.
2. Rulings: every ruling in master-rulings.md that touches these apps is applied.
3. Shape and meaning: the stages follow the glossary (own account, limited outside use, unlimited use); clock 2 ends at the production gate and listing is separate (ADR 0002); anything a user sees or loses before approval sits in a stage's conditions; step actors are honest (an "agent" step must be doable without a human asset, 2FA, payment or identity check); unknowns are in meta.not_found, not guessed.
4. Usefulness: could a developer act on the summary and the verdict card in five seconds? Is any text click-by-click walkthrough (ADR 0001)? Is any sentence vague, padded or salesy?
5. Run npm ci if needed, then npm test, npm run typecheck and bash scripts/secret-scan.sh.

Rules: read-only. Do not edit, commit, push, merge, deploy or run any remote command. No logins, no accounts. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. If you use sub-agents, tell each one never to run any orca orchestration command; only you report, and you re-open every source you report on yourself.

Deliver: one comment on the pull request (gh pr comment 6 --body-file <file>, written with your file tool), then worker_done. Each finding: severity (blocker, should fix, nit), guide and JSON path, what is wrong, the quote or page that shows it, and the fix. Give the count of claims you re-opened and how many held. End with: merge, merge after the listed fixes, or do not merge. Short: no praise.

Extra for this PR: these are the four hardest providers and the ones where the research was most often wrong, so check every ruling in master-rulings.md word for word:
- Google: the AI Tools Addendum line is the narrowest true wording, with no future date, and says it is unverified whether an agent built on Composio counts. Only the dated quota line may sit in upcoming. CASA is one named lab's price at Community level. The verification times show Google's own estimate and the developer reports side by side, with no invented range.
- Meta: the review time shows the official figure and the vendor reports side by side. The builder flags that Composio's default Instagram scopes are Instagram Login scopes that a new Meta app can no longer set up, and lists "does the Composio auth config work with the new login" as an unverified blocker. Check both halves against the pages and say whether the wording is as narrow as the evidence.
- X: "pay per use, no subscriptions"; never "no free tier". Check every price and cap against the X pricing page today.
- LinkedIn: the "only product on the app" rule applies only to the Development tier request for Community Management.
- For all four: a computed date, an effort estimate or a negative inferred from silence is not "Docs say". A step is "agent" only if it needs no human asset, login, 2FA, payment, identity check or consent click. The Composio box on the verdict card holds one decision sentence; redirect URI advice belongs in gotchas.
- Check that every number in a claim text is stated in one of that claim's stored quotes: the verifier compares claim and quote and will downgrade the rest.
