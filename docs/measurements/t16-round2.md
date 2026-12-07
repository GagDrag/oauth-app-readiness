# T16 round 2: the live agent against its first-round bugs

_Worker run 2026-12-07 (UTC), Node on Windows, real Anthropic API, key from the main checkout. Raw streams of every API call I made are in my scratchpad, outside the repo (recorded with the new `--raw` option). Spend is counted from the scripts' cost output; see "Money" at the end: I went over the cap._

## What changed (shipped in this pull request)

| # | File | Change | Measured? |
|---|---|---|---|
| 1 | scripts/record.ts, scripts/research.ts, scripts/run-guide.ts | `--raw <file>`: every streamed request appends its raw stream events to a JSONL file, one `{"request": n}` line before each request. Debug only; write it outside the repo. | used for every call below |
| 3 | agent/parse.ts (+2 tests) | A cited block that repeats the open claim, is a table row, or follows the claim after a pipe (a fourth field) is the model quoting its source: the line keeps the citation and drops the quote. A claim's own next cited sentence is kept. A last field that is empty, or only URLs after a finished sentence, is dropped (a URL that is the fact stays). Linear URL check (review S3). | offline replay of 2 recorded runs (first version): 0 doubled or piped claim texts left (36 + 28 before) |
| 4 | agent/write.ts (+4 tests) | Number guard: a number with letters glued to it is one token that must appear as it is in the sources (3LO, 1024x1024, Q3, 31st, 6mo), unless the letters are a unit (5GB = 5 gb, and a unit keeps the word after it: 100k users is not 100k requests); a word after a number that cannot introduce a unit (with, and, but, if, that, which, is, are, was, were) is not compared; a year-shaped number without a comma matches only the same year in the sources. Fallback: keep the sentences whose numbers are in the referenced claims when the first sentence is one of them; otherwise the first referenced claim, unchanged. | tests only, including the 5 holes from the review |
| 5 | agent/prompts/write.ts | Redirect URI: use the default redirect URI from the auth fields on Composio's toolkit page and confirm the auth config form shows the same one; when the claims say the provider checks the redirect domain, say a forwarder on your own domain is needed. | zoom: fact 4 no longer contradicted (now missing; see below) |
| 6 | agent/prompts/write.ts | Rubrics from spec section 4: difficulty is the kind of gate (removed "or the sources say it takes months"); test users, app roles and beta install links are limited; track 1 is the multi-user path with Composio's default scopes. | 3 apps, see table |
| 7 | agent/prompts/write.ts | Stage bands: a no-review stage is minutes and its time text says so in words; a provider with no review and no cap has limited not_applicable and unlimited minutes; unknown only for a review with no time in the claims. Removed the escape "or its text says unknown". | not measured on X (no money left); shopify and xero no-review stages came back minutes |
| 8 | agent/prompts/write.ts, agent/prompts/research.ts | A community claim with a number, time, price or limit says it is a third party's word ("A third-party guide says ..."); never presented as the provider's. | xero: see table |

Not shipped: a rewrite of the research prompt for coverage (point 2), see "Research coverage". agent/config.ts is unchanged (no tool caps raised).

## 1. Research calls with no citation

### Cause

I recorded 8 research calls (9 requests, one in-run retry) with the original prompt on notion x3, shopify x3, xero, twitter, and 7 more requests with two prompt variants. In every uncited request (5 of 16):

- The model used its tools normally (direct callers, 1 to 3 searches, 1 to 3 fetches), no `pause_turn`, `stop_reason` end_turn. So it is not "answered without tools", not "cited nothing after a resume", and not code-execution callers.
- It then wrote **all** its C, NF and DOMAINS lines as one single text block with **zero** citations in the raw stream. Our parser and `citeOf` are not the cause: there was no citation to drop.
- Once (shopify) it typed the source URL as a fourth field on every C line (`C|composio|...|https://docs.composio.dev/...`), the shape of our NF line.
- Asking again in the same conversation does not help: one continuation turn on a recorded uncited twitter run ("none of your C lines has a citation, write them again citing each source, do not search again") returned 32 C lines, again with 0 citations.

In the cited requests the model wrote the same lines in many text blocks, in three shapes: the claim then an empty cited block (4 calls), the claim written as the cited text (2), or the claim then a cited block repeating the source sentence (2, the cause of point 3).

So the cause is a choice the model makes per request: write the line list as one uncited block. Nothing in our request or stream handling drops citations. I could not find what triggers it; it is not thinking (0 to 153 thinking tokens either way) or the number of tools used. What I did find is that the prompt changes its rate (next table), so the shipped research prompt is the original one plus one sentence.

### Rates

| Research prompt | Requests | With no citation at all | Runs that failed after the in-run retry |
|---|---|---|---|
| Original (round 1), T16 runs 1 and 2 | 33 | 7 | 2 |
| Original, this round (notion x3, shopify x3, xero, twitter) | 9 | 1 (shopify, first attempt) | 0 |
| Variant 1: original + question list + "exactly three fields, no fourth field, no URL, no quote" | 2 (twitter, both attempts) | 2 | 1 |
| Variant 2: original citation wording + question list + fetch guidance (shopify, xero, zoom) | 5 | 2 (xero and zoom, first attempts) | 0 |
| Shipped: original + the third-party sentence | 0 | not measured | |

Before: 8 of 42 requests (19%). The two variants that helped coverage made it worse (4 of 7). The shipped prompt is the original with one added rule (point 8), so I expect the original rate, about 1 in 5 requests, with the in-run retry rescuing most. I did not reach 8 "after" calls on the shipped prompt: the money ran out (see "Money").

What I propose next, not built: make the claim's support checkable by code instead of depending on the model choosing to cite. For example a fourth field with a short exact quote, kept as a citation only when code finds the quote in a page the run fetched. That changes spec section 6 step 3 and ADR 0004's "levels by code from API citations", so it is the owner's call.

## 2. Research coverage

The owner's re-judge of run 2 (PR #16): of 65 facts, 24 stated, 21 partial, 18 missing, 2 contradicted. I read the guides of run 2 against the facts for every fact not stated (41). Causes, by my reading of the saved guide (cited URLs, not_found entries, the text):

| Cause | Missing | Partial (the missing half) | Contradicted | Total |
|---|---|---|---|---|
| (a) The provider's page for the fact was never searched or fetched | 16 | 9 | 1 | 26 |
| (b) The page was read (cited in the guide), but the fact, or its second half, was not written | 0 | 7 | 0 | 7 |
| (c) The writer or a writer prompt rule left it out or turned it around | 2 | 2 | 0 | 4 |
| (d) The provider's page needs JavaScript and the guide used a blog's number | 0 | 1 | 0 | 1 |
| Judge: the fact is in the guide across two claims, or the verdict looks wrong to me | 0 | 2 | 1 | 3 |
| **Total** | **18** | **21** | **2** | **41** |

Per fact:
- (a) missing: github 5 (changelog), notion 5, linear 3, shopify 4, shopify 5, xero 5 (terms), slack 3 (terms), hubspot 5, zoom 2 (GitHub issue), jira 2, jira 3, instagram 1, linkedin 3, linkedin 4, twitter 4, twitter 5. Partial, missing half never read: shopify 3 ("publishes no review time"; the guide used a blog's 2 to 8 weeks), xero 2 (Core price), jira 1 (only the owner can use it before Sharing), jira 4 (Confluence is a separate toolkit), jira 5 (warning, 10 to 15 business days), gmail 2 (lifetime cap, cannot be reset), gmail 4 (no Google fee, lab prices), linkedin 2 (legal organisations only, no published time), twitter 3 (OAuth 1.0a off for new apps). Contradicted: instagram 5 (Meta's App Review page never read; a blog's 2 to 6 weeks used).
- (b): github 3 (remove the scopes you don't need), linear 2 (public distribution, minutes; the guide hedged "appears to"), xero 1 (auth code flow), slack 4 (stay at 10 for the whole review), hubspot 2 (type "I accept the risk"), zoom 3 (beta URL route, OWASP, unlisted apps reviewed too), zoom 5 (10 or 100 installs, 90 days, SSDLC evidence). I cannot split (b) into "research did not write the claim" and "the writer dropped it": run 2 kept no claim table.
- (c): zoom 4 and gmail 5 (the old redirect rule; fixed, point 5), shopify 2 (the old track-1 rule; fixed, point 6), instagram 3 (app roles counted as own_account; fixed, point 6).
- (d): xero 3 (certification needs 10 customers; the guide had "3", from Apideck).
- Judge: github 1 (the reconnect half is in own_vs_managed, the judge quoted today), github 2 (stated in one claim), linkedin 5 (the guide says self-serve apps get no programmatic refresh token; it lacks "60 days" but does not contradict).

Why (a) is so large, from the 8 recorded calls on the original prompt: the research is tiny. Median 1.5 searches and 1 successful fetch per call (the Composio page); notion did 1 search in each of its 3 calls and fetched one Notion page in one of them. Every call first fetched guessed provider URLs, which fail with `url_not_in_prior_context` (11 of 11 guessed URLs). After the search returned the same URLs, the model never fetched them again: it wrote its lines from search snippets and stopped, far below the caps (5 searches, 8 fetches). So the caps are not binding; the prompt ("Keep it short: a few searches") is.

### What I tried, and why it is not shipped

Variant 2 of the research prompt (text below) named the kinds of question (managed app and moving off it, stages, gate and its time on the provider's own page, cost, traction gates, limits before approval, customer admin, requirements including redirect-domain checks, tokens and rate limits, terms that restrict data use, dated changes) and how to spend tools (fetch the Composio page, search, then fetch the provider's pages from the results; a guessed URL fails; a snippet is not enough for a number; one provider page per question; an unreadable provider page is an NF line, never filled by a blog presented as the provider's). It names no provider, product, number or fact.

On shopify, xero and zoom it read more (xero 9 searches over two attempts and 4 fetches, zoom 8 and 4) and the facts I count as stated went from 3 to 7 of 15 (table below). But it had 2 uncited requests of 5, the retries pushed xero and zoom to 0.47 to 0.49 USD and 66 to 70 s to guide, and verified share fell (more distinct URLs than the verifier's 10, and Xero's JavaScript pages come back unreachable). Priority 1 is the citation failures, so I shipped the original research prompt (plus the third-party sentence) and leave variant 2 to a measured decision.

<details><summary>Variant 2, the question list and tool guidance (not shipped)</summary>

The questions a developer needs answered:
1. Composio: what the Composio toolkit page says about its managed app (is there one, what it cannot do, the scopes it requests by default, the auth config fields and default redirect URI, and what it says about moving to your own app).
2. Stages of who may connect: own_account, limited (named outside people under a cap, warning or throttle: test users, app roles, a beta install link), unlimited. What opens each stage.
3. The production gate: the review, verification or security assessment before outside users can connect, which scopes or features trigger it, and how long it takes as the provider's own page states it.
4. Cost: review fees, paid plans or tiers needed to grow, paid assessments, prepaid credits.
5. Traction gates: installs, customers or active connections needed before a review, listing or certification is accepted.
6. Limits before approval: caps on users, installs, connections or organisations, warning screens, and whether a cap can be reset.
7. Customer side: what an admin in the customer's organisation must approve or can block, and caps per customer.
8. Requirements: domain or redirect URL ownership checks, privacy policy, business verification, demo video, and which setup steps an agent could do itself (API or CLI) versus steps a human must do in a web console.
9. Tokens and limits: access and refresh token lifetimes, and rate limits per app.
10. Rules in the developer terms or policies that restrict how API data may be used, and dated upcoming changes.

How to spend your searches and fetches:
- Fetch the Composio toolkit page from the user message first. Then search for the provider's own developer docs on these questions; run independent searches in parallel.
- web_fetch only opens a URL that appeared in a search result or the user message. A URL you guess fails, so search first and fetch the provider's pages from the results.
- A search snippet is not enough for a number, a time, a price or a limit: fetch the provider's page that states it. Spend most of your fetches on the provider's own pages (review or distribution, limits, pricing, terms, changelog), one page per question where you can.
- If a provider page cannot be read, write an NF line saying so, with its URL. Never present a number from a blog, forum or vendor as the provider's.
- Stop when the questions are covered or your tools are used up.
</details>

## 3. Claim text twice, raw table cells

Cause traced in the raw streams: the model writes `C|section|claim` or `C|section|claim|` and then a cited text block that repeats its source sentence (or a table row such as `Connections (maximum) | 5 | 50 | ...`). The parser appended that block to the line. Fixed in parse.ts (test first). After review, a block is dropped only when it repeats the open claim, is a table row, or comes after the claim's closing pipe; a claim written as two cited sentences keeps both.

## 4. Number guard

Fallback before: all referenced claim texts joined (819 characters seen). Now: when the first sentence passes, the sentences whose numbers are all in the referenced claims are kept; otherwise the first referenced claim (the writer's main ref), unchanged. Safety: every number in the result is in the referenced claims. The false alarms in t16.md (3LO, 1024x1024, "50 with", "2020 community") pass. The review's five holes fire: "10 of" against "10 business days", "31st" against "15", "Q3" against "Q1", "2000 requests" against "2,000 users", "6mo" against "60 days". A year-shaped number (1900 to 2099, no comma) is compared without the word after it, but only against the same year written the same way in the sources.

## 7. Stage bands for a provider with no review (X)

Why the rule did not take in run 2: the X research wrote NF lines for "whether X has a capped stage" and "what opens access for any X user, and how long it takes", the writer had no stage claims, and the prompt said "A stage time comes from the claims, or its text says unknown". The writer took that escape for limited and unlimited (refs [], band unknown) while setting difficulty self_serve. The new rule removes the escape, says a no-review stage is minutes in words, and that a provider with no review and no cap has limited not_applicable and unlimited minutes. Not measured on X.

## 8. Pages that need JavaScript (Xero)

In my recorded xero runs the Xero pages were sometimes readable (round-2 recording, 2 fetches ok) and sometimes empty. In the after-run guide the guide says so in its own words ("Xero's Managing Connections page, as shown in a search snippet (the page itself rendered empty), says ..."), the prices are "A third-party guide lists ...", and the certification number came from Xero's own page (10 beta customers), not the blog's 3.

## Before and after, by my own reading of the guides

Before = T16 run 2 (facts from the PR #16 re-judge). After = one run each on the writer changes plus research variant 2 (see above; the shipped research prompt is the original one). Bands and difficulty are against data/guides track 1 as committed. The three after-runs ran in parallel; their times include the in-run retry.

| App | Run | Facts stated / partial / missing / contradicted | Difficulty | Bands agree (scored) | Verified share | Cost (USD) | Seconds to guide | Research requests (uncited) |
|---|---|---|---|---|---|---|---|---|
| shopify | before | 1 / 1 / 3 / 0 | review_for_public_use, expected self_serve: no | 1 of 3 | 20 of 31 | 0.253 | 50.5 | 2 (1) |
| shopify | after | 3 / 0 / 2 / 0 | review_for_public_use: no | 2 of 3 | 19 of 42 | 0.252 | 41.8 | 1 (0) |
| xero | before | 1 / 3 / 1 / 0 | review_for_public_use: yes | 2 of 2 | 16 of 39 | 0.230 | 47.1 | 1 (0) |
| xero | after | 3 / 1 / 1 / 0 | heavy_review: no | 2 of 2 | 7 of 35 | 0.487 | 66.3 | 2 (1) |
| zoom | before | 1 / 3 / 1 / 0 | heavy_review: yes | 1 of 3 | 19 of 30 | 0.178 | 38.0 | 1 (0) |
| zoom | after | 1 / 2 / 2 / 0 | heavy_review: yes | 1 of 3 | 18 of 33 | 0.474 | 69.8 | 2 (1) |
| twitter | after (variant 1) | run failed: no citations after the retry | | | | 0.282 | | 2 (2) |

Notes:
- Shopify track 1 is now the App Store path, as the new rubric says; data/guides/shopify.json still has custom distribution first, so difficulty and the unlimited band disagree until the hand-checked guide follows the rubric. Against its App Store track (heavy_review, unlimited weeks) the agent's review_for_public_use and unknown also disagree.
- Xero difficulty went to heavy_review because the claims mention a security self-assessment (at 1,000 connections). The rubric says heavy_review when the review includes a security assessment; whether a threshold-triggered self-assessment counts is a rubric question for the owner.
- Zoom fact 4 is no longer contradicted. The research did not find the domain-ownership check, so the forwarder sentence did not fire.
- Verified share fell: more pending (more distinct URLs than the verifier's 10) and more unreachable (Xero's pages). "No review: ..." stage times were downgraded 4 times out of 6, because their refs show the setup step, not that there is no review.

## What I expect on the full run

With the shipped research prompt, research coverage stays where run 2 was, so key facts stated will still fail (24 of 65 re-judged; I expect a few more from the writer fixes: shopify 2, zoom 4, gmail 5, instagram 3). Stage bands should gain on X-like providers and lose nothing; difficulty may lose Xero. Uncited research requests about 1 in 5, rescued by the in-run retry most of the time. Claim texts no longer doubled. Summary fallbacks short. Cost and time like run 2. These are expectations, not measurements.

## Not measured

- The shipped research prompt after the change (no money left), and any "after" run on notion, twitter or the other 9 apps.
- Point 7 on X.
- Whether (b) facts were lost by the research or by the writer (run 2 kept no claim table).
- Time in a browser or through the Worker.

## Money

Counted from the scripts' cost output: research-only calls 1.143 (8 calls), twitter full run 0.282 (failed), one continuation test 0.130 (from its usage: 43,737 cache-write, 6,108 cache-read, 26 input, 1,972 output tokens), shopify, xero and zoom full runs 0.252 + 0.487 + 0.474 = 1.213. **Total 2.768 USD, over the revised 2.50 USD cap by 0.27.** The cap was lowered mid-round after 1.14 was spent; I then ran three full guides in parallel at about 0.25 each, and two of them paid for a retry. No API call after that.
