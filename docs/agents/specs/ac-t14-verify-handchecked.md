# T14, first part: run the verifier over the 13 hand-checked guides

You work in the repo GagDrag/oauth-app-readiness on a new branch from main. Your ticket is docs/tickets/T14-fold-field-notes.md, step 2 only (step 1, the field notes, comes after the owner's setup attempts). Read it, then docs/spec.md sections 4 and 6, docs/adr/0004, GLOSSARY.md, agent/verify.ts with its tests, and scripts/verify-guide.ts.

Why now: the live site shows every hand-checked guide as "0 of N claims confirmed", with every claim "not checked", because the verifier has never been run over them. These are the best guides in the library and they look the least checked.

## Work

1. The verifier stops after 10 page fetches (MAX_FETCHES) and 20 requests (MAX_REQUESTS), which is right for a live run on the Worker but leaves most claims of a hand-checked guide unchecked (they cite 20 to 40 pages). Add the smallest way to lift both limits for an offline run: an optional limits argument to verifyGuide whose default is today's values, and a flag --all on scripts/verify-guide.ts. Test first: the default still stops at 10, and the lifted limit checks an 11th URL. Change nothing else in the verifier. Keep at most 5 fetches at a time.
2. The API key is in the main checkout, not in your worktree. Run from your worktree, after npm ci: npx tsx --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars scripts/verify-guide.ts data/guides/<slug>.json --write --all , for all 13 guides. Never print, copy or commit that file. Spend at most 1 US dollar in all.
3. Review every claim that comes back downgraded, disputed or unreachable, by hand, with the page open:
   - The verifier is right (the claim says more than its quote): fix the guide. Add the quote from the page that states the missing part, or narrow the claim to what the quotes say, then run the verifier on that guide again. Log the change in data/handcheck/<slug>.json as a correction with before and after.
   - The verifier is wrong (a faithful paraphrase judged partial, or the quote is on the page in other markup): do not touch the verify state. List the case in the pull request with the claim, the quote and why. If the same cause repeats (for example a kind of markup the quote check misses), say so: that is a verifier bug for the master.
   - Unreachable: say which hosts cannot be read without JavaScript or block bots (the Xero and Meta docs are known cases). The claim stays unreachable; that is the honest state.
   - A verify state changes only by running the verifier. Never edit verify or level by hand. If a re-run does not re-check a claim that already has a final state, find the smallest correct way to re-check it (say what you did) instead of editing the file.
4. Do not change a claim's meaning to make it pass, and do not delete a true claim because its page is hard to fetch.
5. Run npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh and npm run load:local (a fresh worktree needs npx wrangler d1 migrations apply guides_db --local first).
6. Open a pull request against main. Body: a table per guide (claims, confirmed, downgraded, disputed, unreachable, not checked, no source, verified share "N of M"), total cost, the list of guide fixes, and the list of cases where you think the verifier is wrong. Do not merge. Report with worker_done.

You may touch: data/guides, data/handcheck, agent/verify.ts and its test (the limits argument only), scripts/verify-guide.ts.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
