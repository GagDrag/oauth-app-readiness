# Independent check of pull request #18 (the 13 hand-checked guides after the verifier run)

You are an independent checker for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Check pull request #18 (gh pr view 18; git fetch, then check out origin/GagDrag/t14-verify-handchecked read-only). You did not write it: look for what is wrong with it.

What it is: one worker ran the evidence verifier over the 13 hand-checked guides in data/guides, made 175 corrections to claim texts and quotes, logged them in data/handcheck/<slug>.json, and re-ran the fixed verifier (462 of 644 sourced claims confirmed, 134 downgraded, 5 disputed, 42 unreachable, 1 not checked, 3 splits). These 13 guides are the part of the product a developer trusts most, and the badge on them says a human-directed check was done. A wrong correction here is worse than a missing one.

Do this, and spend no API money (no verifier runs, no model calls from scripts; read pages yourself with your web tools):
1. The 5 disputed claims and the 3 split claims: for each, open the cited page, read it, and say what the guide should say: keep, reword (give the wording), or remove. Quote the page sentence.
2. A sample of the corrections: take 30 of the logged corrections, at least 2 from every guide, picked by a rule you state (for example every sixth entry) and not by what looks easy. For each: open the source page, compare the before and after text with what the page says, and judge the correction right, wrong or cannot tell. Include the 3 reverted texts (github requirements/1, gmail cost/2, instagram gotchas/1) and the 2 text fixes the worker kept.
3. A sample of 20 confirmed claims, at least 1 from every guide: open the page and find the quote yourself. A confirmed claim whose quote is not on its page is a blocker.
4. No verify state was set by hand: look at how the states got into the files (the commits, the script, the PR text) and say whether anything was edited outside the script.
5. Two master rulings were applied: Instagram track 2 (Facebook Login with public_profile and email) is self_serve with an Unverified Business Verification blocker worded "test it"; Shopify's App Store track is track 1. Check both read right in the guide as a developer would see it (summary, verdict, steps).
6. The pull request's own code change apart from what PR #20 added (the limits argument in agent/verify.ts and --all in scripts/verify-guide.ts; PR #20's diff was reviewed already): anything wrong?
7. npm ci, npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh, and load the guides locally the way the PR says.
8. Pages that need JavaScript (Xero) or block bots: say so and count them as cannot tell; do not guess.

Read-only: do not edit, commit, push, merge or deploy. Post one comment on the pull request (gh pr comment 18 --body-file <file>, written with your file tool) with three tables (disputed and splits; corrections sample; confirmed sample) and the list of what must change before merge, then report with worker_done. End with merge, merge after the listed fixes, or do not merge. Short: no praise.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

