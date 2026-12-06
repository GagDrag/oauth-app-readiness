# Research: design of the live guide-writing agent

## Context
This repo (C:/Users/Eronix/Code/Composio-Task) is a take-home for Composio (APM, integrations). We are building a website with "OAuth app readiness guides": for a given app (Gmail, Slack, ...) a developer learns how hard and how long it is to get their own OAuth app set up and approved, which steps an agent can do, and how well each claim is supported. Read docs/TASK.md and docs/problem.md first (5 minutes).

You are a research worker. The master session merges your result with others.

## Rules
- Use the skill mattpocock-skills:research. Primary sources first (official provider docs), then community reports. You may use your own sub-agents; check their output yourself before you rely on it.
- Today is 2026-12-06. Docs change: prefer what the live page says today over what you remember, and note a page's own "last updated" date when it has one.
- Deliverable: write docs/research/agent-design.md. Do not edit any other file. Do not commit, branch or push: the master commits.
- Do not create accounts, log in anywhere, accept terms, pay, or enter any credential. Read-only web research plus unauthenticated HTTP calls only.
- Every factual claim gets a source URL, an evidence level and the date checked. Unknown means you write NOT FOUND and where you looked. A guess presented as a fact is the worst possible outcome here: the product is graded on "sound judgment about evidence".
- Plain words, short sentences, no filler. Start the file with a summary of at most 12 lines.
- Before you finish, re-open at least 5 of your cited URLs and confirm each really supports the claim you attached to it. Fix or downgrade what fails, and list what you re-checked at the end of the file.
- Report with worker_done: 5 to 10 lines with the main findings, anything that contradicts docs/problem.md, and decisions the master must take.

## Task
We will build a public web page where someone types an app name or URL and watches an agent research that provider's OAuth app setup and approval process live, then gets a structured guide. A second "verifier" pass re-fetches each cited page and checks that it supports the claim; failed claims are downgraded. Targets: first visible progress within about 5 seconds, a full guide in 1 to 2 minutes, a few cents to low tens of cents per guide. Planned stack (challenge it): a static React + Vite UI and one Cloudflare Worker on workers.dev (free plan if possible), D1 or KV to cache guides, the Claude API with server-side web search and web fetch tools, SSE streaming to the browser.

Load the claude-api skill before anything about the Claude API, and the cloudflare skills (workers-best-practices, wrangler, frameworks-on-cloudflare) for the Workers side. Use Context7 for current docs. Do not answer from memory on prices, limits, model ids or tool versions.

Answer with sources:
1. Claude API server tools for web search and web fetch: current tool type strings and versions, price per use, limits (max uses, domain allow/block lists, max content tokens), how citations come back, what the streaming events look like while a server tool runs (so the UI can show "searching X", "reading Y"), known failure modes (blocked sites, JS-only pages, PDFs).
2. Model choice: compare the current Claude models for this job on price, speed and quality. Recommend one for the researcher and one for the verifier. Estimate tokens and cost per guide with your arithmetic shown, and expected latency. Say what is measured and what is estimated.
3. Getting schema-valid output: structured outputs / strict tool use versus parse-and-validate, how this combines with server tools and streaming, and how to stream partial sections to the UI.
4. Prompt caching: what can be cached here and what it saves.
5. Agent shape: one agentic call versus plan, parallel fetch, then write. Which is faster and more reliable for 1 to 2 minutes? How should the agent represent "not found, check X" and evidence levels so it does not guess? How do we resist prompt injection from fetched pages?
6. Verifier pass: the cheapest design that really checks each claim against its cited page (the citations feature, a re-fetch plus a small model, quote matching). What happens to a claim that fails. Whether it can run after the guide is already shown, updating badges live.
7. Cloudflare Workers: current free and paid plan limits that matter (CPU time, wall time for a streaming response, subrequests, request size), whether a 2 minute SSE stream is fine, whether the run should live in a Durable Object or Workflow so a closed tab does not lose it, static assets with a Vite SPA on Workers, D1 versus KV for cached guides and permalinks.
8. Abuse safety on a public link without login: per-IP rate limiting options on Workers and their cost, a daily spend cap, cache by normalised app name, Turnstile, and Anthropic-side spend limits.
9. Optional Composio lookup: how the agent could check whether a toolkit has a Composio-managed app (see https://docs.composio.dev/toolkits/managed-auth.md, a static list we can ship in the repo, versus the toolkit API which needs a key).

If the environment variable ANTHROPIC_API_KEY happens to be set, you may run a small measurement (at most 1 US dollar in total) of one research call and report real latency and token counts. If it is not set, do not ask for one: mark numbers as estimates.

End with: a recommended architecture in at most 20 lines, a cost and latency table, a risk list, and the open decisions for the master.
