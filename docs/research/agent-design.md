# Research: design of the live guide-writing agent

_Written 2026-12-06. All sources were fetched live on 2026-12-06. Claude docs pages show no "last updated" date. For Cloudflare pages the page's own modified date is given in the source list._

## Summary (12 lines)

1. **Tools.** Use `web_search_20260318` ($10 per 1,000 searches) and `web_fetch_20260318` (free, you pay only tokens). Both include built-in code-based filtering at no extra charge. Web fetch cannot render JavaScript and cannot fetch a URL it has not already seen in the conversation. [docs A1, A2, A4]
2. **Models.** Researcher: Claude Sonnet 5.5 ($2/$10 per MTok, rated "Fast"). Verifier: Claude Haiku 5.5 ($0.10/$0.50, "Fastest"). Opus 5.5 costs about twice as much as Sonnet 5.5, and Haiku 5.5 is the cheap option to A/B test. [docs A4, A5]
3. **Cost (estimate).** About $0.33 per new guide with Sonnet 5.5 and caching on, or about $0.82 with caching off. The searches cost $0.06 of that. A cached guide costs $0. No measurement: ANTHROPIC_API_KEY was not set.
4. **Latency (estimate).** 110 to 220 s untuned, 60 to 120 s with hard caps. Output tokens and the number of tool calls drive it. Anthropic publishes no tokens-per-second figure. The 1 to 2 minute target is at risk unless the tool calls and output are capped.
5. **Shape.** Two calls, then a verifier. (a) A research call with web tools streams progress and writes cited "claim lines". (b) A write call with no tools turns the claims into JSON that matches the schema (structured outputs). (c) The verifier runs after the guide is shown and updates badges live.
6. **Why two calls.** Citations and `output_config.format` cannot be combined: the API returns a 400 error. Web search citations are always on. Whether web search plus structured outputs also fails: NOT FOUND, untested. [docs A7, A8, A1]
7. **Verifier.** Code re-fetches each cited page and checks that the quoted text is on it. Then Haiku judges whether the quote supports the claim. Estimated under $0.01 per guide. Failed claims are downgraded and stay visible, never deleted.
8. **Caching.** Put one `cache_control` on the request. The API then caches each server-tool result inside the loop. That is where most of the saving comes from (about $0.70 down to about $0.14 per guide, estimate). [docs A10]
9. **Workers.** A 2-minute SSE stream is allowed on Free: no wall-clock limit while the client is connected, and waiting on fetch is not CPU time. The open risk is Free's 10 ms CPU per request when parsing the stream. It must be measured, or the master pays $5/month for Paid. [docs C1]
10. **Closed tab.** A plain Worker loses the run (waitUntil gets at most 30 s). A Durable Object keeps it going for up to 15 minutes and is available on Free. Workflows have no push stream to the browser. [docs C3, C6, C8]
11. **Storage and abuse.** Use D1 for guides and counters: its free tier allows 100k row writes/day, against KV's 1,000 writes/day and up to 60 s staleness. Add Turnstile (free), a strict daily cap counted in D1 or a DO, cache by normalized name, and an Anthropic workspace spend limit as the hard backstop. [docs C14–C22, A12]
12. **Composio.** Ship managed-auth.md parsed into static JSON (139 managed, 548 BYO; it parses with one regex). The toolkit API needs an API key: tested, returns 401 without one. [docs P1, P3; tested T1]

**Nothing here contradicts docs/problem.md.** Its counts (139 managed, 548 bring-your-own) match the live page today. One nuance: that list covers only toolkits that support OAuth. [docs P1]

Evidence levels used: **docs** (official page says so), **tested** (I ran an unauthenticated call), **community** (third-party report), **inferred** (my reasoning, with the facts it rests on), **estimate** (arithmetic on stated assumptions, not measured), **NOT FOUND**. Source keys (A1, C4, ...) are listed at the end.

---

## 1. Server tools: web search and web fetch

### Versions and type strings
- Web search versions: `web_search_20250305` (basic), `web_search_20260209` (adds dynamic filtering), `web_search_20260318` (adds `response_inclusion`). [docs A1]
- Web fetch versions: `web_fetch_20250910` (basic), `_20260209` (dynamic filtering), `_20260309` (adds `use_cache` cache bypass), `_20260318` (adds `response_inclusion`). [docs A2]
- Dynamic filtering is available on Claude 4.6 and later models. The API provisions code execution for it automatically. You do not add a code execution tool. [docs A1, A3]
- Code execution is free when used with web search or web fetch _20260209 or later. [docs A4]
- Both tools list support for claude-opus-5-5, claude-sonnet-5-5 and claude-haiku-5-5, among others. [docs A1, A2 frontmatter]
- An org admin can disable either tool in the Console. The request then fails with a 400 invalid_request_error. [docs A1, A2]

### Price
- Web search: **$10 per 1,000 searches**, plus tokens. Search results count as input tokens. A failed search is not billed. [docs A1, A4]
- Web fetch: **no additional cost**, only tokens. Examples on the page: an average 10 kB page is about 2,500 tokens, a 100 kB docs page about 25,000, a 500 kB PDF about 125,000. [docs A2, A4]

### Limits and knobs
- `max_uses` caps calls per turn on both tools. Failed calls count. Web fetch has "no default limit". [docs A1, A2]
- `allowed_domains` or `blocked_domains`, not both (400). Subdomains are included automatically. Web fetch matches the domain only, so an entry with a path never matches a fetch. No `*.` wildcards. [docs A3]
- `max_content_tokens` (web fetch) truncates fetched text. The limit is approximate and does not apply to PDFs. [docs A2]
- URL length is limited to 250 characters (error `url_too_long`). [docs A2]
- Web fetch can only fetch URLs already seen in the conversation: in user messages, client tool results, or earlier search or fetch results. It cannot fetch URLs that appear only in Claude's output or only in the system prompt. [docs A2]
  - **Design consequence (inferred):** put the app's known doc URLs (for example from the Composio toolkit page) in the **user** message, not the system prompt.
- The server-side loop pauses after **10 iterations per request** by default (`stop_reason: "pause_turn"`). The Worker must re-send the paused content unchanged, with the same tools, and cap the number of resumes. [docs A11, A3]
- Web fetch caches pages by default. `use_cache: false` forces a fresh fetch but adds latency. [docs A2]

### How citations come back
- Web search citations are **always on**. Each `web_search_result_location` has `url`, `title`, `encrypted_index` and `cited_text` ("up to 150 characters"). These fields are not billed as tokens. [docs A1]
- Raw search results come back as `encrypted_content`, so **our code cannot read the search snippet text**. It sees only `cited_text`. [docs A1]
- Web fetch citations are **off by default**. Turn them on with `citations: {enabled: true}`. A cited text block then carries `char_location` (start and end char index plus `cited_text`). The full fetched text is in the `web_fetch_tool_result` document block, so our code can keep a snapshot of each fetched page. [docs A2]
- Streaming: citations arrive as `citations_delta` inside `content_block_delta`. [docs A8]

### Streaming events while a tool runs (for "searching X", "reading Y")
- A `server_tool_use` block opens with `content_block_start` (`name: "web_search"` or `"web_fetch"`). Its input then streams as `input_json_delta`: `{"query": ...}` or `{"url": ...}`. Then there is a pause while the tool runs. The result block (`web_search_tool_result`, with url and title per result, or `web_fetch_tool_result`) arrives whole in one `content_block_start`, with no deltas. [docs A1, A3, A6]
  - UI mapping (inferred): show "Searching: <query>" when the query JSON completes, "Found N results" on the result block, "Reading <url>" for a fetch, and "Could not read <url>: <error_code>" on an error result.
- When dynamic filtering runs a search or fetch from inside code, the nested blocks carry a `caller` field. `response_inclusion: "excluded"` drops them from the response. **Keep the default `"full"`**: the UI needs those blocks for progress, and the verifier needs the fetched text. [docs A1, A2]
  - NOT FOUND: whether nested (code-driven) calls stream one by one, or only when the code run ends. Looked in A1, A2, A3 and A6. Measure it.
- Progress text between tool calls: on Opus 5.5 and Sonnet 5.5, `thinking.display: "updates"` (beta header `thinking-display-updates-2026-08-18`) returns short readable progress updates as `thinking_delta`. A "pause of several seconds" before one opens is normal. [docs A13]
- Usage counts the calls in `usage.server_tool_use.web_search_requests` / `web_fetch_requests`. The usage in `message_delta` is cumulative. [docs A1, A2, A6]

### Failure modes
- Errors **do not raise**. They come back as HTTP 200 with a result whose `content` is an error object instead of a list. [docs A1, A2]
  - Search error codes: `too_many_requests`, `invalid_tool_input`, `max_uses_exceeded`, `query_too_long`, `request_too_large`, `unavailable`. [docs A1]
  - Fetch error codes: `url_not_allowed` (domain rules, private addresses, **robots.txt**, URLs that look like they contain a credential), `url_not_accessible` (HTTP error), `url_not_in_prior_context`, `unsupported_content_type` (only text, HTML and PDF), `content_too_large` (PDF over the limits), `url_too_long`, `max_uses_exceeded`, `too_many_requests`, `unavailable`. [docs A2]
- **JS-only pages:** "The web fetch tool currently does not support websites dynamically rendered with JavaScript." [docs A2] This matters for us: the Composio take-home Notion page itself is JS-only (docs/TASK.md). Many developer portals and some docs sites may be too (inferred). The agent should report "could not read, JS-rendered page" rather than guess.
- **PDFs:** supported. They come back as base64 and are handled like an attached PDF, with page-number citations. [docs A2, A8]
- **Bot protection:** one vendor test of 12 shop pages (2026-10-22) found 4 sites returned HTTP 403 to the fetch tool. The assistant reported null rather than guess. [community K1: 1 report, from a scraping vendor with a commercial interest, on shop pages, not provider docs] Expect some provider pages to block both Anthropic's fetcher and our Worker's re-fetch (inferred).
- A web fetch in the same parallel group as a client tool does not run yet: the API returns `stop_reason: "tool_use"`. **Avoid client tools in the research call** (inferred from A3).

## 2. Model choice

| Model | ID | Input / output per MTok | Cache read | 5-min cache write | Comparative latency | Default effort |
|---|---|---|---|---|---|---|
| Claude Fable 5.2 | `claude-fable-5-2` | $8 / $40 | $0.20 | $10 | Moderate | high |
| Claude Opus 5.5 | `claude-opus-5-5` | $4 / $20 | $0.20 | $5 | Moderate | medium |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | $2 / $10 | $0.10 | $2.50 | Fast | high |
| Claude Haiku 5.5 | `claude-haiku-5-5` | $0.10 / $0.50 (prompts ≤100k tokens; $0.50 / $2.50 above) | $0.01 | $0.125 | Fastest | medium |

[docs A4, A5, A19]

- Speed: Anthropic publishes only relative labels (Moderate, Fast, Fastest). It gives **no tokens-per-second numbers**: NOT FOUND in A5, A19 or the model pages. [docs A5]
- Fast mode (`speed: "fast"`) gives "up to 2.5x higher output tokens per second" on Opus 5.5 and Fable 5.2 only, at $8/$40 for Opus 5.5. It does not speed up time to first token. [docs A16, A4]
- Quality for this task: **NOT MEASURED**. There is no public benchmark for "research OAuth approval processes". Haiku 5.5 is described for "classification, routing, extraction, and subagent tasks". Sonnet 5.5 is described as "the best combination of speed and intelligence ... agentic tool use". [docs A19, A5]
- Effort: lower effort means "fewer and terser tool calls" and fewer tokens. Effort is a behavioural signal, not a hard budget. [docs A14]
- Task budgets (beta `task-budgets-2026-03-13`, set in `output_config.task_budget`): the model sees a token countdown and finishes gracefully. Useful to cap the research loop. Minimum total is 20,000. [docs A15; the minimum comes from the claude-api skill, not re-read on A15]

**Recommendation.**
- **Researcher: Sonnet 5.5 at effort `medium`** with a task budget. It is half Opus 5.5's price, the next tier up in speed, and the docs pitch it at agentic tool use.
- **Verifier and claim-checker: Haiku 5.5 at `low`.**
- **Writer (call b): Sonnet 5.5.** It makes the difficulty and time judgments.
- Before committing, A/B **Haiku 5.5 as the researcher** on 3 known apps (Gmail, Slack, Shopify). It would cut the token cost about 20x, but searches would then be most of the cost (see the table). (inferred)

### Tokens and cost per new guide (estimate, not measured)

Assumptions (estimate):
- 5,000 tokens of static prefix (system prompt, tool definitions, instructions).
- 6 searches adding about 2,000 tokens each after filtering, and 8 fetches adding about 3,000 each (`max_content_tokens` 6,000). The final context is about 5k + 12k + 24k = **41k tokens**.
- About 15 sampling steps in the server loop, reading an average prefix of about 23k tokens each: about **350k cache-read tokens**. Each new chunk is written to cache once: about **41k cache-write tokens**.
- Research output (thinking, progress and claim lines): about **6k tokens**.
- Write call: about 12k input and 4k output. Verifier: 8 pages × (4k in + 300 out).

| Item | Sonnet 5.5 researcher | Opus 5.5 researcher | Haiku 5.5 researcher |
|---|---|---|---|
| Searches 6 × $0.01 | $0.060 | $0.060 | $0.060 |
| Cache reads 350k | 0.35 × $0.10 = $0.035 | 0.35 × $0.20 = $0.070 | 0.35 × $0.01 = $0.004 |
| Cache writes 41k | 0.041 × $2.50 = $0.103 | 0.041 × $5 = $0.205 | 0.041 × $0.125 = $0.005 |
| Uncached input ~2k | $0.004 | $0.008 | $0.000 |
| Output 6k | 0.006 × $10 = $0.060 | 0.006 × $20 = $0.120 | 0.006 × $0.50 = $0.003 |
| **Research call** | **≈ $0.26** | **≈ $0.46** | **≈ $0.07** |
| Write call (Sonnet 5.5): 12k × $2 + 4k × $10 per M | $0.064 | $0.064 | $0.064 |
| Verifier (Haiku 5.5): 32k × $0.10 + 2.4k × $0.50 per M | $0.005 | $0.005 | $0.005 |
| **Total per new guide** | **≈ $0.33** | **≈ $0.53** | **≈ $0.14** |
| Same, research call without caching (350k × input price) | ≈ $0.82 | ≈ $1.81 | ≈ $0.17 |

- Prices: [docs A4]. All token counts: **estimate**.
- Search results count as input tokens, and later loop iterations re-read them. [docs A1] That is why caching inside the loop matters (section 4).
- Thinking tokens count as output. [docs A14]

### Latency (estimate, not measured)
- Formula (inferred): T ≈ TTFT + (tool calls × time per tool) + (output tokens ÷ output speed) + the write call.
- Example with guessed inputs: 14 tool calls × 2–4 s = 28–56 s; 6k output at an assumed 60–120 tokens/s = 50–100 s; write call 4k tokens = 35–70 s. **Total about 110–220 s.** That is over the 2-minute target.
- Levers, in order (inferred):
  1. Cap tools: search `max_uses` 4, fetch `max_uses` 6.
  2. Make the claim lines terse.
  3. Run the write call on Haiku 5.5, or skip it (see section 3, option B).
  4. Use `effort: low`.
  5. Use Opus 5.5 fast mode (more output speed, about 4x Sonnet's price per token).
- **First visible progress within 5 s** is easy: the Worker sends an SSE "started" event plus the Composio lookup result at once (milliseconds), before the model's first token. The first "Searching: ..." line depends on Sonnet's time to first token plus brief thinking. NOT FOUND as a published number. Estimate: a few seconds.

## 3. Getting schema-valid output

Facts:
- Structured outputs = `output_config.format` (JSON) and/or `strict: true` on a tool. Constrained decoding means "always valid". Exceptions: `stop_reason` `refusal` or `max_tokens`, so still check stop_reason. [docs A7]
- They work with streaming: accumulate the text, then parse. [docs A7]
- **Incompatible with citations**: enabling citations on a `document` or `search_result` block together with `output_config.format` returns a 400 error. [docs A7, A8]
- Web search citations "are always enabled". [docs A1] **NOT FOUND:** whether a request with the web_search tool plus `output_config.format` is rejected or works. A7 and A8 name document and search_result blocks only. Not testable without a key.
- Schema limits per request: 20 strict tools, **24 optional parameters**, **16 union-type parameters** (for example `["string","null"]`), plus an internal "Schema is too complex" limit and a 180 s compile timeout. The first use of a schema adds compile latency. Compiled grammars are cached for 24 h. [docs A7]
- Changing `output_config.format` invalidates the prompt cache for that conversation. [docs A7]
- Opus 5.5 and Sonnet 5.5 reject forced `tool_choice` `any` / `tool` with a 400. Use `auto` plus a prompt, or structured outputs. [claude-api skill, cached 2026-11-03; not re-read on a live page]
- The citations page's own pattern for "structured data with citations": ask for one `field: value` line per fact and parse the lines in code. "Avoid ... prompts that ask for only JSON", which yield few or no citations. [docs A8]

**Recommended design (inferred from the facts above):**
- **Call (a), research.** Web tools on, citations on for fetch, **no `output_config.format`**. Prompt: write one line per fact, `<section>|<claim>`, or `NOTFOUND|<section>|<what>|<urls checked>`. The Worker parses the text blocks into a claim table `{id, section, claim, citations:[{url, cited_text}]}`, following the A8 parsing steps. A claim with no citation becomes `uncited`.
- **Call (b), write.** No tools and no citations. `output_config.format` with the guide schema. The input is the claim table as JSON in the user message. Every guide statement must reference claim ids. Its level is set by **code**, not by the model: cited claim → `docs` or `community` (by domain list); `uncited` → `inferred`; `NOTFOUND` → a not-found entry. This removes the open web-search-plus-structured-outputs question entirely.
- **Schema rules.** Mark every field `required` (stays under the 24 optional limit). Use `status` enums instead of nullable unions (stays under 16). Keep sections as fixed keys, not an open map.
- **Streaming partial sections.** Fixed top-level keys come out in schema order. The SDK's partial-JSON parsing, or a tolerant parser in the browser, can render each section once its key closes. Property order follows the schema. [docs A7 has a "Property ordering" section; I did not read it in detail.] For call (a), stream the parsed claim lines into a "Findings" panel as they arrive.
- **Option B, faster but weaker.** Skip call (b): the research call itself ends by calling a client tool `submit_guide` with `strict: true` and `eager_input_streaming: true`. That saves one model call (about 30–70 s, estimate). But the claims lose API citations: the model types URLs and quotes itself. The verifier would then carry all the weight, and section 1 advises against client tools in the research call. Use B only if measured latency forces it.

## 4. Prompt caching

- What can be cached here (all inferred from the docs rules):
  - (1) The static prefix: tools, system prompt and schema instructions.
  - (2) **The growing context inside the server-tool loop.** This is the big one.
  - (3) The claim table, if the verifier makes several Haiku calls on the same prefix.
- **Automatic breakpoint on server-tool results.** When the request has at least one `cache_control`, the API puts a 5-minute cache breakpoint on each server-tool result before the next loop step. Later steps then read the prefix from cache. Without any `cache_control` this does not happen. [docs A10] **So always send top-level `cache_control: {type: "ephemeral"}`.** [docs A9]
- Cache reads cost 0.05x input on Sonnet 5.5 and Opus 5.5, and 0.1x on Haiku 5.5. A 5-minute write costs 1.25x, a 1-hour write 2x. [docs A4]
- Minimum cacheable prefix: 512 tokens on Opus 5.5, Sonnet 5.5 and Haiku 5.5. A shorter prefix silently does not cache. [docs A9]
- Toggling web search, web fetch or citations changes the system prompt and invalidates the system and message caches. So calls (a) and (b) do not share a cache, which is fine. [docs A9, A10]
- Uncached input counts toward the input-tokens-per-minute (ITPM) rate limit. Cache reads do not. [docs A12]
- **Saving (estimate, from section 2):** the research call's 350k prefix re-reads cost $0.70 uncached on Sonnet 5.5, against about $0.035 read plus $0.10 written. That is **about 80% off the research call's token bill**. Cross-guide caching of the 5k static prefix saves under $0.01 per guide. It only hits if another guide starts within 5 minutes; a 1-hour TTL is not worth it at demo traffic. (inferred)

## 5. Agent shape

**Options:**
- **A. One agentic call** (research and write in one streamed request).
  - Simplest code.
  - One prefix to cache.
  - Progress comes free.
  - Sequential, so slowest. [inferred]
- **B. Plan, then parallel research, then write.** A fast planning call lists 3–4 sub-questions and candidate official URLs. The Worker runs 3–4 research calls in parallel (registration and scopes; review and verification; limits before approval; automation and APIs). A write call merges them.
  - Faster wall time (the slowest branch, not the sum).
  - Branches fail in isolation.
  - Costs more: each branch re-pays the prefix and may repeat searches.
  - Uses more Worker subrequests. Free allows 50 per request. [docs C1]
  - More code. [inferred]
- **C. Recommended: two calls (research, then write) as in section 3**, with hard caps. It adds one call to A but buys schema-valid output plus real citations.
  - Which shape is actually faster: **NOT MEASURED.** Measure C first. Switch to B (parallel branches feeding the same write call) only if C misses 2 minutes after the caps in section 2.

**How not to guess (design, inferred):**
- The schema has no free-text "fact" field without evidence. Each statement is `{text, claim_ids[], level}` and **code** sets `level` from the claims. The model cannot set `docs` itself.
- Each section has a required `not_found: [{what, checked_urls[], next_step}]` list. Example next_step: "Ask Meta developer support". An empty list must be a deliberate choice.
- Levels: `docs` (official domain and the cited quote found), `community` (non-official domain, with the number of independent sources), `inferred` (names the claim ids it rests on), `not_found`. `tested` is **never** produced by the live agent. It is reserved for the curated library, where a human or agent actually tried it.
- Verdict fields (difficulty, both clocks) must cite claim ids. If none support them, the field says "unknown" with a reason. It never shows a range with no basis.
- The prompt tells the model that a fetch error is a finding: "Could not read X (JS-rendered / 403)" goes into `not_found`.

**Prompt injection from fetched pages:**
- Anthropic's guidance for indirect injection: keep third-party content in tool results (server-tool results already are), say in the system prompt that tool, search and document content is untrusted data that never overrides instructions, and JSON-encode untrusted strings. [docs A18]
- Web fetch only follows URLs already in context, and refuses credential-looking URLs not supplied by us. That limits exfiltration. There are no secrets in the prompt to leak (we never put keys in prompts). [docs A2; inferred]
- What else limits the damage (inferred):
  - The research call has **no client tools and no side effects**.
  - Call (b) never sees raw pages, only the claim table.
  - The verifier re-checks every claim against the page text.
  - The UI renders guide text as plain text, never as HTML (no XSS), and only links to URLs that came from tool results.
- The user's typed input is also untrusted: cap it at about 100 chars, JSON-encode it in the user message, and reject anything that is not an app name, domain or URL. A Haiku pre-screen with structured output is the documented pattern if needed. [docs A18]

## 6. Verifier pass

**Cheapest design that really checks (inferred, built on documented pieces):**
1. **Collect.** For each claim: its URL and `cited_text`. Fetch citations give exact char offsets into the document text we already hold from the `web_fetch_tool_result`. Search citations give a quote of 150 chars or less, but the page text is encrypted, so we must re-fetch. [docs A1, A2]
2. **Re-fetch** each distinct URL from the Worker with plain `fetch()`: no tokens, no Anthropic charge. Strip the HTML and normalize whitespace. Check whether the cited text is on the page (exact match, then a fuzzy match of 90% or more).
   - Waiting on fetch costs no CPU, but parsing does count. [docs C1]
   - Each fetch is a subrequest: Free allows 50 per request, Paid 10,000. [docs C1]
   - Cap at about 10 pages.
3. **Judge.** One Haiku 5.5 call per page (or one for all pages), with `output_config.format`. Input: page excerpt (±1,500 chars around each quote) plus the claims. Output per claim: `supports | partial | contradicts | unrelated` and a one-line reason. Cost about $0.005 per guide (section 2, estimate).
   - The same check could use the API's citations feature on a `document` block, but citations cannot be combined with structured output (400). A plain structured verdict is simpler. [docs A7, A8]
4. **Outcome per claim (proposed policy):**
   - Quote found and judged `supports` → keep the level and show a "verified 2026-12-06" badge.
   - Quote found but `partial` or `unrelated` → downgrade to `inferred` with a "source does not fully say this" badge.
   - `contradicts` → mark it **disputed**, show the page's quote next to it, and remove it from verdict inputs.
   - Page not re-fetchable (403, JS-rendered, timeout) → badge "could not re-check", level unchanged. Being unable to check is not the same as failing.
   - Never silently delete a claim. The guide shows counts: "23 checked, 19 verified, 2 downgraded, 2 could not re-check".
5. **Timing.** Run it **after** the guide is shown. Stream `verify` events (claim id, new status) over the same SSE stream or DO connection, so badges flip live. Write the final status to D1 with the guide. Estimated 10–20 s for parallel fetches plus Haiku calls (estimate; Haiku is rated "Fastest" [docs A5]).
6. **If the verifier downgrades something a verdict rests on**, recompute the verdict's confidence label in code (for example "Clock 2 based on 1 verified source"). Do not call the model again. (inferred)

## 7. Cloudflare Workers

Facts (page modified dates in the source list):
- **Free:** 100,000 requests/day (then Error 1027), **10 ms CPU per HTTP request**, 50 subrequests per request. **Paid ($5/month minimum):** 30 s CPU by default (up to 5 min), 10,000 subrequests, 10M requests/month included. [docs C1, C2]
- "Waiting on network requests (such as `fetch()` calls ...) does **not** count toward CPU time." [docs C1]
- "There is no hard limit on duration for HTTP-triggered Workers. As long as the client remains connected, the Worker can continue processing, making subrequests, and streaming a response body." [docs C1]
- Response body has no enforced limit. Request body is up to 100 MB on a Free zone. Memory is 128 MB per isolate. [docs C1]
- On client disconnect, tasks "may be canceled". `waitUntil()` extends work by at most 30 s, shared across all calls. [docs C1, C3]

**Is a 2-minute SSE stream fine?** On wall time, yes on both plans. [docs C1] The open risk is **CPU on Free**: parsing about 2 minutes of Anthropic SSE events, the claim lines and our own SSE re-emits must fit in 10 ms total. NOT FOUND: any doc that says whether this fits. **Measure it on Free first.** If it trips, Workers Paid ($5/month) removes the risk. (inferred)

**Durable Object vs Workflow vs plain Worker:**
- **Durable Objects:**
  - Available on Free (SQLite-backed only): 100k requests/day, 13,000 GB-s/day, 5 GB storage. [docs C4, C5]
  - A promise in `ctx.waitUntil` keeps the DO alive "for up to 15 minutes ... This lets work continue after the client disconnects." [docs C6]
  - Open outbound fetches also prevent eviction for up to 15 minutes. There are no shutdown hooks, so write state incrementally. [docs C7]
  - CPU: the DO limits page says "30 seconds (default)" per request. It also says "Workers limits also apply. Limits that depend on your Workers plan are identified on that page." **Unclear whether Free's 10 ms applies inside a DO.** [docs C4] Measure.
- **Workflows:**
  - Free: 10 ms CPU per step, 3,000 steps/day. Wall time per step is unlimited. [docs C8, C9]
  - The browser can only poll `instance.status()`. Built-in progress streaming: NOT FOUND (C10, workflows events page, docs search). Poor fit for a live view. (inferred)
- **Recommendation (inferred):**
  - v1: a plain Worker streams SSE straight from the Anthropic stream. Least code. The run is lost if the tab closes, which the README states as a limitation.
  - If time allows: one `GuideRun` DO keyed by the normalized app slug. It (a) survives tab close, (b) dedupes two people asking for the same app at once, (c) stores events in SQLite so a reload replays them. The browser connects by SSE or WebSocket.

**Static Vite SPA on Workers:**
- "Requests to static assets are free and unlimited." Paths in `run_worker_first` count as Worker requests. [docs C11]
- Config: `assets.not_found_handling: "single-page-application"` and `run_worker_first: ["/api/*"]`. Browser navigations do not invoke the Worker (compat date 2025-04-01 or later). [docs C12, C13]
- The `@cloudflare/vite-plugin` supports SPAs with an API Worker. [docs C23]
- Asset limits: 20,000 files on Free, 25 MiB per file. [docs C1]

**D1 vs KV for guides and permalinks:**
- **KV Free:** 100k reads/day, **1,000 writes/day**, 1 write/s to the same key. Changes can take "up to 60 seconds or more" to show elsewhere. [docs C14, C15]
- **D1 Free:** 5M rows read/day, **100k rows written/day**, 500 MB per database, 50 queries per invocation. Rows up to 2 MB, so a 50 KB guide fits. [docs C16, C17]
- **Use D1** (inferred): far more writes, read-after-write consistency for a permalink opened right after generation, and the same database holds counters and verification status.
- Proposed tables: `guides(slug PK, json, created_at, model, cost_usd)` and `runs(id, slug, ip_hash, day, cost_usd)`.

## 8. Abuse safety on a public link with no login

- **Turnstile** in front of "Generate". Free: up to 20 widgets, unlimited challenges. The server must verify the token at `POST https://challenges.cloudflare.com/turnstile/v0/siteverify`. Tokens last 300 s and work once. [docs C21, C22]
- **Per-IP limit:**
  - **Rate Limiting binding:** approximate and per Cloudflare location. The period is 10 or 60 s. For one strict limit, the docs point to a Durable Object. [docs C18] Plan availability and price: **NOT FOUND** (C18, C2).
  - For a per-day limit the binding's 60 s window does not fit anyway. Use a D1 row per (ip_hash, day), for example 3 new guides per IP per day. (inferred)
- **WAF rate-limit rules** belong to a zone you own (Free: 1 rule, 10 s period). [docs C19] workers.dev is a Cloudflare-managed zone, and your own zone's settings do not apply to it. [docs C20] So WAF rules most likely need a custom domain. That is inferred: no page says it outright.
- **Daily spend cap:** before each new run, the Worker sums today's `cost_usd` in D1 (or a DO counter for strictness) and refuses past, say, $5/day. Cost comes from `usage` multiplied by the price table. Over the cap, the site shows "live generation paused for today; browse the library". (inferred)
- **Cache by normalized name:**
  - Lowercase. Strip the scheme, "www.", paths and punctuation.
  - Map aliases to the Composio slug list (for example "google mail" and "gmail.com" to `GMAIL`).
  - Serve a cached guide if it is under N days old, with a "regenerate" link that also counts against limits. (inferred)
- **Anthropic-side hard stop:**
  - Each usage tier has a monthly spend cap (Start $500, Build $1,000, Scale $200,000). At the cap: 429 `enforced_spend_limit_reached` until the 1st of next month. [docs A12]
  - You can set an org or **workspace** spend limit below the cap. When hit, the API returns 400 invalid_request_error. [docs A12]
  - A limit on the default workspace "might not count or stop some usage", so **use a dedicated workspace and key** for the site. [docs A12]
- **Cloudflare-side:** Workers and DO spending limits exist on Paid and block new invocations past a threshold. [docs C1, C2]

## 9. Composio lookup

- https://docs.composio.dev/toolkits/managed-auth.md has two sections, "Composio-managed OAuth available (139)" and "Bring your own OAuth app (548)". Rows look like ``| [Gmail](/toolkits/gmail.md) | `GMAIL` |``. It "covers only toolkits that support OAuth". Its frontmatter has `last_updated: null`. [docs P1]
- Per-toolkit pages are public. For example gmail.md shows "Composio-managed OAuth available? Yes". [docs P4]
- The API `GET /api/v3.1/toolkits/{slug}` returns `composio_managed_auth_schemes` and authenticates "with your project API key in the `x-api-key` header". [docs P2, P3]
- Unauthenticated `GET https://backend.composio.dev/api/v3/toolkits/gmail` and `/api/v3.1/toolkits/gmail` both return **401**. [tested T1, 2026-12-06]
- **Recommendation:**
  - A build-time script parses managed-auth.md with one regex into `composio-toolkits.json`: `{slug, name, managed: bool, page}`. Ship it in the repo.
  - The Worker matches the normalized name. It puts the match, and the toolkit page URL, into the research call's **user** message, so web fetch is allowed to read it (section 1).
  - Show it in the guide's Composio note with the list's fetch date.
  - No key on the public path. Optionally refresh the JSON in CI.

---

## Recommended architecture (20 lines)

1. Static React + Vite SPA served as Workers static assets (free). Routes `/api/*` go to the Worker, on workers.dev.
2. `POST /api/guides` {query}: validate (≤100 chars), check the Turnstile token with siteverify, normalize to a slug, look up the slug in the static Composio JSON.
3. If D1 holds a fresh guide → return it. Otherwise check the per-IP limit and the daily $ cap (D1), then start a run.
4. Open the SSE response at once: send `started` and the `composio` match (first progress well under 5 s).
5. Call (a), research: Sonnet 5.5, `effort: medium`, task budget, `thinking.display: "updates"`, top-level `cache_control`.
6. Its tools: `web_search_20260318` (max_uses 4–6) and `web_fetch_20260318` (max_uses 6–8, citations on, max_content_tokens 6000). Stream it.
7. Relay events to the UI: "Searching: q", "Reading: url", "Could not read: url (code)", progress updates, and parsed claim lines as they complete.
8. Handle `pause_turn` (cap at 3 resumes). Parse the text blocks and citations into a claim table, keeping fetched page text.
9. Call (b), write: Sonnet 5.5, no tools, `output_config.format` = guide schema, input = the claim table as JSON. Stream it; render each section when its key closes.
10. Code assigns evidence levels from the claim ids. Save the guide to D1 and send `guide_ready` with the permalink.
11. Verifier: re-fetch up to 10 cited URLs in parallel, match quotes, then Haiku 5.5 structured verdicts. Stream `verify` events, then update D1.
12. Record `usage` multiplied by the price table as `cost_usd` in D1 (this feeds the daily cap).
13. A dedicated Anthropic workspace with its own spend limit is the hard backstop.
14. Plan: start on Workers Free and measure CPU. Move to Paid ($5/month) if the 10 ms limit trips.
15. Upgrade path: move steps 4–12 into a `GuideRun` Durable Object keyed by slug (survives tab close, dedupes, replays events).
16. The curated library uses the same schema, with `tested` allowed there only.

## Cost and latency table

| Case | Cost per guide | Latency | Basis |
|---|---|---|---|
| Cached guide (D1 hit) | ~$0 | <1 s | inferred |
| New guide, Sonnet 5.5 researcher and writer, Haiku 5.5 verifier, caching on | ≈ $0.33 | 110–220 s untuned; target 60–120 s with caps | estimate |
| Same, caching off | ≈ $0.82 | same | estimate |
| Opus 5.5 researcher | ≈ $0.53 | Moderate vs Fast (no numbers published) | estimate |
| Haiku 5.5 researcher (quality unknown) | ≈ $0.14 | fastest tier | estimate |
| Verifier alone (8 pages, Haiku 5.5) | ≈ $0.005 | 10–20 s after the guide is shown | estimate |
| Daily cap example: 15 new guides | ≈ $5/day | n/a | estimate |

Nothing in this table is measured. ANTHROPIC_API_KEY was not set, so no run was made. The first real run should log `usage` and wall time per phase to replace these numbers.

## Risks

1. **Latency over 2 minutes.** Output speed is unpublished, and the write call adds a full generation. Fixes: caps, low effort, a Haiku writer, option B, or fast mode.
2. **Workers Free CPU (10 ms)** may not cover parsing a 2-minute stream. It is also unclear whether it applies inside a DO. Fix: measure, or pay $5/month.
3. **JS-only and bot-protected provider pages** (Meta, Notion-style portals) return nothing. The guide gets thin, with many "could not read" items. The verifier's re-fetch from Cloudflare IPs may also be blocked.
4. **The model writes claims without citations, or the parser misses citations.** Handled: such a claim becomes `inferred` by code, so it is shown with a lower level, never hidden.
5. **Search citations give only 150 chars** and encrypted snippets, so verification of search-only claims needs a re-fetch.
6. **Indirect prompt injection** from fetched pages. Limited by having no side-effect tools, the claim-table indirection, verification and plain-text rendering. Still possible: misleading content that the verifier rates as "supported".
7. **Cost abuse** through cache-busting names. Handled by Turnstile, per-IP and daily caps in D1, and the workspace spend limit.
8. **API drift.** Tool versions changed twice in 2026 (_20260209, _20260309, _20260318). Pin the versions and re-check before submission.
9. **Unknown: web_search plus `output_config.format`** compatibility. The design avoids depending on it.

## Open decisions for the master

1. Workers Free (measure CPU first) or Paid at $5/month from the start?
2. Plain streaming Worker (run lost on tab close) or a `GuideRun` Durable Object now?
3. Researcher model: Sonnet 5.5 (recommended), or spend 20 minutes A/B testing Haiku 5.5 on 3 known apps? Is Opus 5.5 worth about 1.6x the cost?
4. Two-call design (real citations, schema-valid; recommended) or single call plus a strict `submit_guide` tool (faster, weaker evidence)?
5. Caps: searches and fetches per run, the daily $ cap (suggest $5), new guides per IP per day (suggest 3), and guide freshness (suggest 30 days).
6. Who provides the Anthropic key and workspace, and the spend limit on it? The master or the user must create it; I did not.
7. Whether to spend about $1 measuring one real run (latency, tokens, CPU) before building the UI. Strongly suggested.

## Not found (and where I looked)

- Output tokens per second for any current model: A5, A19, the Sonnet and Opus model pages, A16 (gives only "up to 2.5x" relative).
- Whether web_search plus `output_config.format` is rejected: A1, A7, A8, A3.
- Whether code-driven (dynamic filtering) nested tool calls stream one by one: A1, A2, A3, A6.
- Rate Limiting binding plan availability and price: C18, C2.
- An explicit statement that WAF rate-limit rules do not work on workers.dev: C19, C20.
- Whether Workers Free 10 ms CPU applies inside Durable Objects: C4, C1.
- Push-streaming progress from Workflows: C10, the Workflows events page, docs search.
- Community reports on web fetch failures beyond one vendor test (K1): the web search returned mostly docs mirrors and blogs restating docs.

## Sources (all checked 2026-12-06)

Claude docs (no page dates shown):
- A1 https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool
- A2 https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-fetch-tool
- A3 https://platform.claude.com/docs/en/agents-and-tools/tool-use/server-tools
- A4 https://platform.claude.com/docs/en/about-claude/pricing
- A5 https://platform.claude.com/docs/en/about-claude/models/overview
- A6 https://platform.claude.com/docs/en/build-with-claude/streaming
- A7 https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- A8 https://platform.claude.com/docs/en/build-with-claude/citations
- A9 https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- A10 https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-use-with-prompt-caching
- A11 https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
- A12 https://platform.claude.com/docs/en/api/rate-limits
- A13 https://platform.claude.com/docs/en/build-with-claude/thinking
- A14 https://platform.claude.com/docs/en/build-with-claude/effort
- A15 https://platform.claude.com/docs/en/build-with-claude/task-budgets
- A16 https://platform.claude.com/docs/en/build-with-claude/fast-mode
- A17 https://platform.claude.com/docs/en/agents-and-tools/tool-use/fine-grained-tool-streaming
- A18 https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks
- A19 https://platform.claude.com/docs/en/models/haiku-5-5/overview

Cloudflare docs (page modified date in brackets, from the page's JSON-LD; read by my sub-agent, key quotes re-checked by me):
- C1 https://developers.cloudflare.com/workers/platform/limits/ [2026-11-25]
- C2 https://developers.cloudflare.com/workers/platform/pricing/ [2026-12-03]
- C3 https://developers.cloudflare.com/workers/runtime-apis/context/ [2026-11-18]
- C4 https://developers.cloudflare.com/durable-objects/platform/limits/ [2026-11-13]
- C5 https://developers.cloudflare.com/durable-objects/platform/pricing/ [2026-11-13]
- C6 https://developers.cloudflare.com/durable-objects/api/state/ [no date captured]
- C7 https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/ [2026-10-30]
- C8 https://developers.cloudflare.com/workflows/reference/limits/ [2026-11-10]
- C9 https://developers.cloudflare.com/workflows/reference/pricing/ [2026-11-04]
- C10 https://developers.cloudflare.com/workflows/build/workers-api/ [no date captured]
- C11 https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ [2026-11-12]
- C12 https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/ [2026-10-12]
- C13 https://developers.cloudflare.com/workers/static-assets/ [2026-11-30]
- C14 https://developers.cloudflare.com/kv/platform/limits/ [2026-10-30]
- C15 https://developers.cloudflare.com/kv/concepts/how-kv-works/ [2026-04-21]
- C16 https://developers.cloudflare.com/d1/platform/pricing/ [2026-10-30]
- C17 https://developers.cloudflare.com/d1/platform/limits/ [2026-11-30]
- C18 https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ [2026-11-12]
- C19 https://developers.cloudflare.com/waf/rate-limiting-rules/ [2026-08-25]
- C20 https://developers.cloudflare.com/workers/configuration/routing/workers-dev/ [2026-11-06]
- C21 https://developers.cloudflare.com/turnstile/plans/ [2026-12-01]
- C22 https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ [2026-12-01]
- C23 https://developers.cloudflare.com/workers/vite-plugin/ [2026-11-06]

Composio:
- P1 https://docs.composio.dev/toolkits/managed-auth.md [last_updated: null]
- P2 https://docs.composio.dev/reference/api-reference/toolkits/getToolkitsBySlug.md
- P3 https://docs.composio.dev/reference/api-reference/toolkits.md
- P4 https://docs.composio.dev/toolkits/gmail.md

Tested:
- T1 `curl -s -o /dev/null -w "%{http_code}"` against https://backend.composio.dev/api/v3/toolkits/gmail and /api/v3.1/toolkits/gmail, no auth. Both returned 401 (2026-12-06).

Community:
- K1 https://scraping-bot.io/blogs/scrape-ecommerce-website-with-claude (2026-10-22; 1 report, from a vendor with a commercial interest)

## Method and re-checks

- I fetched the Claude docs as Markdown (`<url>.md`) with curl. A sub-agent fetched the Cloudflare and Composio pages. I re-checked its key quotes against its saved copies (14 quotes, all present) and re-fetched C1 live: the wall-time and 10 ms CPU lines are there.
- The claude-api skill (model table cached 2026-11-03) was used only as a pointer. Every price, model ID and tool version above was re-read on the live page, except the two items marked "claude-api skill".
- Context7 was not used: the providers' own live Markdown pages are the primary source.
- **Re-opened before finishing (separate fetch, exact string check):**
  1. A1: "$10 USD per 1,000 searches", the `web_search_20260318` line, "Up to 150 characters of the cited content". OK.
  2. A2: "does not support websites dynamically rendered with JavaScript", "**no additional cost**", `url_not_in_prior_context`, "There is no default limit". OK.
  3. A8: "Citations and structured outputs are incompatible". OK.
  4. A11: "The default limit is 10 iterations for each request". OK.
  5. A10: "only applies when your request already has at least one `cache_control` marker". OK (my first string check missed on whitespace; confirmed by a substring search).
  6. A4: the Sonnet 5.5 and Haiku 5.5 price rows, "Code execution is free when used with web search or web fetch." OK.
  7. C6: "This lets work continue after the client disconnects". OK.
  8. P1: "(139)" and "(548)" headings. OK.
- No claim needed downgrading after the re-checks. One claim was narrowed while writing: the citations/structured-outputs conflict is documented for document and search_result blocks only, so for web_search it is marked NOT FOUND, not stated as fact.
