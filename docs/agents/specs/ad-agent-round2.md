# Agent round 2: make the live agent pass its evals for honest reasons

You work in the repo GagDrag/oauth-app-readiness on a new branch from main. The live agent failed the first eval round on the 13 hand-checked apps: 7 of 9 checks. Read first, in this order: docs/measurements/t16.md (the whole file: it is your bug list), docs/spec.md sections 4 (with the new Rubrics block), 6 and 10, agent/ (research.ts, parse.ts, levels.ts, write.ts, assemble.ts, run.ts, prompts/), eval/facts/, and the saved generated guides in eval/results/2026-12-06-2-guides/ next to data/guides/. Load the claude-api skill before touching a prompt or a request, and mattpocock-skills:diagnosing-bugs for point 1. Use mattpocock-skills:tdd for code.

The product is graded on sound judgment about evidence. A guide that says less but says it right beats a guide that says more. Never raise a number by weakening a check.

## Work, most important first

1. Research calls with no citation: 7 of 33 calls came back with no citation at all, and two app runs failed. Find the cause; do not guess. Record the raw response of a research call (a debug option that writes the raw stream to a file outside the repo's tracked files), reproduce on the apps that failed (notion, shopify), and look at what the model did: answered without tools, cited nothing after a pause_turn resume, wrote claim lines before reading, or something in our request. Fix the cause. Report the rate before and after on at least 8 research calls.
2. Research coverage: on the apps the judge did judge, only 54 percent of the key facts were stated; the bar is 71 percent. For every fact in eval/facts that run 2 missed, work out why from the saved guide: the page was never searched or fetched, it was fetched but the claim was not written, the claim was written but the writer dropped it, or the page cannot be read without JavaScript. Give the counts per cause. Then fix the biggest causes in a general way: the research prompt may name the kinds of question a developer needs answered (what gates each stage, how long each review takes on the provider's own page, what it costs, traction gates, limits before approval, what the customer's admin must approve, token and refresh limits, upcoming changes, what Composio's own page says about its managed app) and how to spend its searches and fetches. It must not name any provider, product, number or fact: the 65 facts are the exam, and a prompt that contains the answers makes the exam worthless. You may raise the tool caps in agent/config.ts if cost stays under 0.35 US dollars and time to guide under 70 seconds at the median; say what you changed and why.
3. Research claim text: some claims hold their sentence twice with no space, or raw table cells. Trace it in parse.ts or the stream handling, test first, fix.
4. Number guard: when it fires on the summary, the fallback joins whole claim texts (819 characters seen). The summary on the verdict card must stay short: propose and build the smallest fallback that is still safe (never a number that is not in the referenced claims). Fix the false alarms listed in t16.md ("3" from "3LO", "1024" from "1024x1024", a year next to a word) without opening a hole.
5. Writer prompt, redirect URI: the fixed rule contradicts providers that check the redirect domain. New rule: tell the developer to use the default redirect URI from the auth fields on Composio's toolkit page and to confirm the auth config form shows the same one; when the claims say the provider checks that you own the redirect domain, say a forwarder on your own domain is needed.
6. Writer prompt, rubrics: bring difficulty, the limited stage and track 1 in line with the Rubrics block in spec section 4. Difficulty is the kind of gate, not its length, so remove "or the sources say it takes months".
7. Stage bands still unknown for providers with no review (X): find out why the rule did not take and fix it.
8. Pages that need JavaScript (Xero's docs): the agent then leans on blogs and gets facts wrong. It must not present a blog's number as the provider's. Check what the guide says in that case and make it say plainly that the provider's page could not be read, with the blog claim at Community level.

## Measuring

- The key is in the main checkout: use --env-file=C:/Users/Eronix/Code/Composio-Task/.dev.vars . Never print, copy or commit it. Run npm ci first.
- Money: at most 3.50 US dollars in all, counted from your result files. Use single-app runs (scripts/run-guide.ts, or eval/run.ts with --apps and --partial) on 4 to 6 apps that failed for different reasons. Do not run the full 13: the master runs the final eval after your pull request merges.
- Another worker is fixing the judge in eval/ at the same time. Do not edit eval/ or web/. If you need a judge, read the guides yourself against the facts.
- Write docs/measurements/t16-round2.md: cause counts for the missed facts, the citation-failure cause and rates, what you changed and why, before and after on the apps you ran (facts stated by your own reading, bands, difficulty, verified share, cost, seconds), and what you expect on the full run. Real numbers only; say what you did not measure.

## Deliver

npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh. Open a pull request against main with the before and after table in the body. Do not merge. Report with worker_done.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
