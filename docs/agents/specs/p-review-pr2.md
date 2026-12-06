# Review pull request #2 (hand-checked guides: Slack, HubSpot, Zoom, Atlassian)

You are an independent checker for the repo GagDrag/oauth-app-readiness, in the worktree of the branch t09-seeds-review. Review pull request #2. It adds data, not code: four guide files, their hand-check logs and eval facts. You did not write them: your job is to find claims that are wrong, overstated or badly labelled. The product is graded on "sound judgment about evidence", so a wrong "Docs say" label is the worst defect.

Read first: docs/spec.md sections 4, 5, 9, 10; docs/adr/0001, 0002, 0004, 0010; GLOSSARY.md; docs/research/master-rulings.md; docs/research/claims-recheck-results.md; docs/tickets/T09-seeds-review.md. The branch starts from night-base (main plus the T00 skeleton), so read the diff with git diff origin/night-base...HEAD.

Check, per guide:
1. Evidence: pick at least 10 claims labelled "docs" per guide, weighted to the verdict card (difficulty, the three stages and their times, cost, the Composio box) and to anything surprising. Open each source URL today and confirm the quote is on the page and really supports the claim text. Report every miss with the claim's JSON path.
2. Rulings: every ruling in master-rulings.md that touches these apps is applied.
3. Shape and meaning: the stages follow the glossary (own account, limited outside use, unlimited use); clock 2 ends at the production gate and listing is separate (ADR 0002); anything a user sees or loses before approval sits in a stage's conditions; step actors are honest (an "agent" step must be doable without a human asset, 2FA, payment or identity check); unknowns are in meta.not_found, not guessed.
4. Usefulness: could a developer act on the summary and the verdict card in five seconds? Is any text click-by-click walkthrough (ADR 0001)? Is any sentence vague, padded or salesy?
5. Run npm ci if needed, then npm test, npm run typecheck and bash scripts/secret-scan.sh.

Rules: read-only. Do not edit, commit, push, merge, deploy or run any remote command. No logins, no accounts. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. If you use sub-agents, tell each one never to run any orca orchestration command; only you report, and you re-open every source you report on yourself.

Deliver: one comment on the pull request (gh pr comment 2 --body-file <file>, written with your file tool), then worker_done. Each finding: severity (blocker, should fix, nit), guide and JSON path, what is wrong, the quote or page that shows it, and the fix. Give the count of claims you re-opened and how many held. End with: merge, merge after the listed fixes, or do not merge. Short: no praise.
