# Research: Composio's auth model

## Context
This repo (C:/Users/Eronix/Code/Composio-Task) is a take-home for Composio (APM, integrations). We are building a website with "OAuth app readiness guides": for a given app (Gmail, Slack, ...) a developer learns how hard and how long it is to get their own OAuth app set up and approved, which steps an agent can do, and how well each claim is supported. Read docs/TASK.md and docs/problem.md first (5 minutes).

You are a research worker. The master session merges your result with others.

## Rules
- Use the skill mattpocock-skills:research. Primary sources first (official provider docs), then community reports. You may use your own sub-agents; check their output yourself before you rely on it.
- Today is 2026-12-06. Docs change: prefer what the live page says today over what you remember, and note a page's own "last updated" date when it has one.
- Deliverable: write docs/research/composio-auth.md and one data file docs/research/composio-toolkits.json. Do not edit any other file. Do not commit, branch or push: the master commits.
- Do not create accounts, log in anywhere, accept terms, pay, or enter any credential. Read-only web research plus unauthenticated HTTP calls only.
- Every factual claim gets a source URL, an evidence level and the date checked. Unknown means you write NOT FOUND and where you looked. A guess presented as a fact is the worst possible outcome here: the product is graded on "sound judgment about evidence".
- Plain words, short sentences, no filler. Start the file with a summary of at most 12 lines.
- Before you finish, re-open at least 5 of your cited URLs and confirm each really supports the claim you attached to it. Fix or downgrade what fails, and list what you re-checked at the end of the file.
- Report with worker_done: 5 to 10 lines with the main findings, anything that contradicts docs/problem.md, and decisions the master must take.

## Task
Explain, with sources, how Composio's auth works for a developer and where it hurts. Start from https://docs.composio.dev/llms-index.txt (every docs page has a .md version, for example https://docs.composio.dev/toolkits/managed-auth.md). There is also a docs search MCP at https://mcp.docs.composio.dev/mcp.

Answer these:
1. Terms, each defined in two lines with a source: OAuth app, managed app, custom auth config, auth config, connected account, Connect Link, session, user ID, toolkit, scopes, triggers.
2. Managed vs own app: what exactly changes (consent screen name, scopes, rate limits, triggers, polling), per the docs. Slack has two managed apps: what is the difference?
3. The move to your own app: every step, the redirect/callback URL (default value, custom domain or callback forwarder options and their limits), what breaks (reconnect, triggers), precedence rules for auth configs.
4. The toolkit API: what does GET https://backend.composio.dev/api/v3.1/toolkits/{slug} return (composio_managed_auth_schemes, auth fields, default scopes)? Does any toolkit endpoint work without an API key? Try unauthenticated calls and record the exact response. Do not sign up for a key. Document the response shape from the API reference so a builder can code against it.
5. Composio already publishes provider setup guides at https://composio.dev/auth and https://composio.dev/auth/<toolkit> (linked from the migration doc), and toolkit pages at https://docs.composio.dev/toolkits/<slug>.md. Read at least 6 (googleapps or gmail, github, slack, hubspot, plus two bring-your-own ones such as shopify and xero). What do they cover, and what do they leave out (approval time, review requirements, rejection reasons, cost, what can be automated, evidence)? This decides how our product must differ, so be concrete and quote.
6. What goes wrong for developers in practice: search GitHub issues (ComposioHQ/composio), Reddit, X, Discord archives, blog posts for problems with managed apps, own OAuth apps, redirect URI mismatches, Google "unverified app" screens, shared rate limits. Community level evidence, with links.
7. Data file: parse https://docs.composio.dev/toolkits/managed-auth.md into docs/research/composio-toolkits.json: an array of {name, slug, managed: true|false}, plus a top-level fetched date and source URL. Check the counts against the page headings (139 and 548 on 2026-12-06).

End with: "What this means for the product" (5 bullets), and "Open questions for Composio".
