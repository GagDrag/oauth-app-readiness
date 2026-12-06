# T25: research coverage round (the live agent reads too few pages)

You are a builder for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Test first where it is code. Open a pull request against main, do not merge, report with worker_done. Money: at most 2.00 US dollars in all, counted from result files; stop at the cap and report what you have.

## Where we are

The live agent (agent/: research call, writer call, verifier) fails its eval gate, honestly published on /report. Run 2 under the final judge: 24 of 65 key facts stated (the bar is 46), 23 partial, 18 missing, 0 contradicted; stage bands 30 of 38 (the bar is 32); everything else passes (docs/spec.md section 10 has the pass line). The judge is now stable and calibrated, so these are real gaps in the guides.

Read docs/measurements/t16.md and docs/measurements/t16-round2.md first. The second one holds the cause analysis from the last round: 26 of 41 not-stated facts are on pages the research never read (it does 1 to 3 searches and 1 to 2 fetches, its guessed URLs fail, and it does not fetch the URLs a search returned); some research requests come back as one block with zero citations (5 of 16 recorded) and a follow-up turn did not fix that; a "questions plus fetch guidance" prompt raised stated facts from 3 to 7 of 15 on shopify, xero and zoom but raised uncited requests (2 of 5), pushed cost to 0.47 to 0.49 and lowered the verified share, so it was not shipped.

## The job

Make the research read the pages that matter and write their facts as cited claims, inside these limits: median cost at most 0.50 US dollars per guide, median time to the guide on screen at most 90 seconds, median verified share at least 70 percent. The agent now runs in Node on a Vercel function (ADR 0011), so Worker CPU no longer limits the design; the function may run 240 seconds.

The design is yours. Ideas I would weigh, none of them an order:
- Two research calls in parallel, split by subject (the provider's own rules; Composio's side of the setup), each with a short question list and its own search and fetch budget. Each call holds half as much, the time stays the same, and a call that comes back uncited is retried alone at half the price.
- Tell the research to fetch a page a search returned instead of guessing a URL, and give it enough fetches.
- Ask for the claim lines as it reads, after each page, instead of one block at the end. Check whether that is why citations vanish: load the claude-api skill and read what the docs say about citations with web search and web fetch before you form a theory.
- The question list comes from the guide schema (what every developer needs to know for any provider: who reviews, what it costs, what the caps are before review, which scopes Composio asks for by default, whether a managed app exists, what the redirect and domain rules are, what customers must approve). It must never come from eval/facts: no provider name and no provider fact in any prompt. I will have that checked.

## Method

- Code changes test first (merging two research outputs, DOMAINS, duplicate claims, the retry of one failed call). Keep runGuide's events and the Guide schema as they are. Do not touch the evidence levels, the verifier, the number guard or the judge.
- Measure on at most five apps: shopify, xero and zoom (the same three as last round, so before and after compare) and two apps outside the eval set, picked before you look at any output. Use the --raw recorder to see what the research really did (searches, fetches, uncited requests). Judge the three eval apps with the judge on main (eval/judge.ts, Sonnet; scripts/judge-calibration.ts shows how to call it on one guide).
- Report a table per app, before and after: facts stated, partial, missing, contradicted; difficulty right or not; bands; verified share; searches and fetches; uncited requests; cost; seconds to the guide. For the two outside apps: claims, verified share, cost, seconds.
- If the gain is not real, or a limit breaks, say so plainly and ship the smaller thing that is real. A prompt that only looks better is worth nothing here: one full eval run (3 US dollars) follows your pull request and will be published whatever it shows.
- Write docs/measurements/t16-round3.md with what you tried, the numbers and the money.

Run npm ci, npm test, npm run typecheck, npm run build, npm run build:fn and bash scripts/secret-scan.sh. The API key is in the main checkout: --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars ; never print or copy it. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

