# T16 round 3 (T25): research coverage

_Worker run 2026-12-07 (UTC), Node on Windows, real Anthropic API, key from the main checkout. Raw streams of every request are in my scratchpad, outside the repo (`--raw`). Money is counted from the usage in those streams and the scripts' cost output; see "Money"._

## Result: not shipped

I built two research calls in parallel and measured them on shopify and xero, plus dropbox as an outside app. The gain on key facts is too small to call real (3 to 4 stated on two apps), and the cost per guide roughly doubled (0.42 and 0.56 USD; the limit is a median of 0.50). The money ran out before zoom and quickbooks. So this pull request takes the agent back to main. It ships the raw-recorder fix and this report. The experiment stays in the branch history (commit "Two parallel research calls, provider rules and Composio's side (measured, not shipped)", a07a9c8), with its tests.

The full eval after this pull request would run the same agent as main. At 0.42 to 0.56 USD per guide, the two-call design would cost about 6 USD for 13 apps, not 3.

## What I read first: citations with web search and web fetch (API docs, 2026-12-07)

- **Web search** results are always citable. **Web fetch** documents are citable only with `citations: {enabled: true}`; we set it.
- **The citations page** says: "Avoid user or system prompts that ask for only JSON ... A request with such a prompt succeeds, but the response might contain few or no citations." For structured data with citations it recommends "one line per field ... cite the document for each line. After the colon, write only the value, with no explanation or quotation."
- **Claude Sonnet 5.5** (the research model; model-migration guide, "Text between tool calls comes back in thinking blocks"): notes the model writes between tool calls come back as progress-update **thinking** blocks, not text blocks. A thinking block carries no citations, and our parser never reads it.

So "write the claim lines after each page, as you read" cannot work on this model. Lines written between tool calls would come back as thinking summaries with no citations, and the parser would drop them. Every recorded run (round 2's and mine) wrote all its lines in the final answer, after the last tool call. Whether that final block carries citations is the model's choice for each request. Round 2 found no cause in our code, and I found none either.

## What I built (commit a07a9c8, reverted in the next commit)

- **Two calls in parallel.** One researches the provider's own rules: stages, production gate and its review time, caps, traction gates, listing, cost, requirements, dated changes. The other researches Composio's side and the setup: the toolkit page, the tier of the default scopes at the provider, redirect URI rules, customer-side approval, setup steps, token lifetimes. Both use one system prompt, so the second call reads the first call's cache. Only the Composio call gets the toolkit page. Each call can make 5 searches and 6 fetches.
- **Retry.** A call whose claim lines carry no citation is retried on its own. The live view drops every claim on `restart`, so the other call's claims are sent again after it. The run fails only when no merged claim has a citation.
- **Merge.** One id counter for both calls and their retries. Levels come from the DOMAINS lines of both calls. A claim both calls wrote (same text, ignoring case, spaces and the final full stop) is kept once, with the citations of both.
- **Tests first** (agent/research.test.ts, agent/parse.test.ts, agent/run.test.ts): both calls start before either resumes; each gets its own questions, and only the Composio call gets the toolkit page; the merge keeps ids unique, takes DOMAINS from both and keeps a duplicate claim once; the retry runs only the uncited call and re-sends the other call's claims after the restart; a call still uncited after its retry is kept as unverified when the other call has citations; a refusal carries the cost of both calls. runGuide's events and the Guide schema are unchanged. 410 tests passed on that commit.
- **The question list** comes from the guide schema (stages, gate, review time, caps, traction, listing, cost, requirements, scopes and their tier, redirect rules, customer approval, steps, token lifetimes, terms, dated changes). It names no provider and no fact from eval/facts.

### Two prompt versions

| Version | Runs | Research requests | With no citation at all |
|---|---|---|---|
| A: a numbered question list in the user message, "do all your searching first, then write your whole answer once", the docs' wording for cited lines | dropbox | 4 (both calls and both retries) | **4** |
| B: the main prompt almost word for word, plus one sentence per call naming its part, the extra "find out" items above, and fetch guidance in place of "Keep it short: a few searches" | shopify, xero | 4 | **0** |

Version A wrote every request's lines as one text block with zero citations, the failure round 2 described. Across the three prompts with a numbered question list (round 2's variants 1 and 2, and my version A), 8 of 11 requests had no citation. On the main prompt it was 8 of 42 (T16 runs and round 2). This points at the question list, not at the split. Four requests are too few to prove version B's rate.

## Before and after

Before = T16 run 2 (judged by the round-4 re-judge, eval/results/2026-12-06-2-rejudge-4.json). Difficulty and bands are compared again with today's data/guides. After = one run each with version B, judged with eval/judge.ts on main (Sonnet). Verified share = confirmed claims over claims with a web source.

| App | Run | Facts stated / partial / missing / contradicted | Difficulty right | Bands agree (scored) | Verified share | Searches / fetches (failed) | Research requests (uncited) | Cost (USD) | Seconds to guide |
|---|---|---|---|---|---|---|---|---|---|
| shopify | before | 1 / 2 / 2 / 0 | yes | 2 of 3 | 20 of 31 (65%) | not recorded | 2 (1) | 0.253 | 50.5 |
| shopify | after | 2 / 2 / 1 / 0 | yes | 3 of 3 | 25 of 39 (64%) | 6 / 7 (4) | 2 (0) | 0.418 | 43.9 |
| xero | before | 2 / 2 / 1 / 0 | no (review_for_public_use, expected heavy_review) | 2 of 2 | 16 of 39 (41%) | not recorded | 1 (0) | 0.230 | 47.1 |
| xero | after | 2 / 1 / 2 / 0 | no (same) | 2 of 2 | 26 of 46 (57%) | 8 / 7 (3) | 2 (0) | 0.562 | 52.6 |
| zoom | after | not run: money | | | | | | | |

- **Before, searches and fetches.** Run 2 kept no per-app counts. Round 2's recordings of the main prompt had a median of 1.5 searches and 1 successful fetch per call.
- **Facts.** On the two apps, 3 stated before and 4 after, with 0 contradicted in both. Shopify went from 1 to 2 stated. On xero the stated facts changed places and one partial became missing. Round 2 saw swings this size between runs of the same prompt, so this is not a measured gain.
- **Coverage did go up.**
  - shopify: 59 claim lines, 3 provider pages read, 11 not-found lines.
  - xero: 78 claim lines, 4 pages read, 9 not-found lines.
  - The calls made 2 to 4 searches and 1 to 6 fetches each.
  - Guessed or unreadable URLs still fail: 7 of 14 fetches failed.
- **Cost.**
  - Each research call cost 0.15 to 0.26 USD: 130K cache-read tokens, 34K to 57K cache-write tokens and 3K to 6K output tokens.
  - Research was 0.36 USD (shopify) and 0.50 USD (xero), against 0.15 to 0.20 USD for the single call before.
  - Writer 0.045 and 0.051 USD, verifier about 0.013 USD.
  - The median of the two finished after-runs is 0.49 USD, at the limit, and xero alone is over it.
- **Time.** 43.9 s and 52.6 s to the guide, under 90 s. The parallel calls kept the time where it was.
- **Verified share.** 64% and 57%. Both are under 70%, before and after. Xero rose because more of its claims cite pages the research had fetched.

### Outside apps (picked before any run: dropbox, quickbooks)

| App | Prompt | Claims | Verified share | Cost (USD) | Seconds |
|---|---|---|---|---|---|
| dropbox | A | run failed: no citation in any of 4 requests; 125 claim lines streamed, all uncited | - | 0.603 | about 52 to the error |
| quickbooks | - | not run: money | | | |

## What I would do next (not done)

1. **Cut the cost of the split before measuring it again.** For example 3 searches and 4 fetches per call, or `max_content_tokens` 4000. Each request re-reads its growing context, so cache reads dominate. Measure it on the same three eval apps.
2. **Keep the main prompt's citation wording and never add a numbered question list.** If a list is needed, write it as the main prompt's "Find out" bullets.
3. **Make support checkable in code** (round 2's proposal: a short exact quote per line, kept only when code finds it on a page the run fetched). Uncited requests stay a model choice per request, and the eval cannot pass while 1 in 5 requests can lose every citation. This is the owner's call (spec section 6 step 3, ADR 0004).

## Also in this pull request

- **scripts/record.ts.** Each raw event line now carries `"r": n`, the number of the request it belongs to. Requests made in parallel interleave in the file. Without the tag, my dropbox recording could not be split by request (only its usage totals could be read).

## Money

| Item | USD |
|---|---|
| dropbox full run, prompt A (failed in research; 4 research requests) | 0.603 |
| shopify full run, prompt B | 0.418 |
| xero full run, prompt B | 0.562 |
| Judge, shopify and xero (Sonnet, one judging each) | 0.036 |
| **Total** | **1.619 of 2.00** |

A zoom run would have cost about 0.42 to 0.56 USD, more than the 0.38 USD left, so I stopped.
