# Research: provider deep dives, review needed for public distribution

## Context
This repo (C:/Users/Eronix/Code/Composio-Task) is a take-home for Composio (APM, integrations). We are building a website with "OAuth app readiness guides": for a given app (Gmail, Slack, ...) a developer learns how hard and how long it is to get their own OAuth app set up and approved, which steps an agent can do, and how well each claim is supported. Read docs/TASK.md and docs/problem.md first (5 minutes).

You are a research worker. The master session merges your result with others.

## Rules
- Use the skill mattpocock-skills:research. Primary sources first (official provider docs), then community reports. You may use your own sub-agents; check their output yourself before you rely on it.
- Today is 2026-12-06. Docs change: prefer what the live page says today over what you remember, and note a page's own "last updated" date when it has one.
- Deliverable: write docs/research/providers-review.md. Do not edit any other file. Do not commit, branch or push: the master commits.
- Do not create accounts, log in anywhere, accept terms, pay, or enter any credential. Read-only web research plus unauthenticated HTTP calls only.
- Every factual claim gets a source URL, an evidence level and the date checked. Unknown means you write NOT FOUND and where you looked. A guess presented as a fact is the worst possible outcome here: the product is graded on "sound judgment about evidence".
- Plain words, short sentences, no filler. Start the file with a summary of at most 12 lines.
- Before you finish, re-open at least 5 of your cited URLs and confirm each really supports the claim you attached to it. Fix or downgrade what fails, and list what you re-checked at the end of the file.
- Report with worker_done: 5 to 10 lines with the main findings, anything that contradicts docs/problem.md, and decisions the master must take.

## Task
Research what it takes to create an OAuth app and get it approved for production at each of these providers: Slack, HubSpot, Zoom, Atlassian (Jira and Confluence, OAuth 2.0 3LO).

Fill the shape in docs/research/_guide-template.md once per app, in the one file docs/research/providers-review.md. Depth matters more than polish: these become the hand-verified seed guides the live agent is later scored against.

Focus on what a developer cannot easily learn from one doc page:
- the real time to production approval (official statement AND what people report), and what makes it shorter or longer;
- limits before approval (user caps, own-workspace-only, warning screens);
- the exact assets a reviewer asks for;
- common rejection reasons and the appeal path;
- whether app creation can be automated (API, CLI, manifest) and what stops an agent (CAPTCHA, 2FA, payment, ID documents).

Notes: for each, separate clearly "works unlisted / in my own workspace" from "anyone can install". Slack: distribution without the Marketplace vs Marketplace review, rate-limit changes for non-Marketplace apps, app manifests and the manifest API. HubSpot: the current app model (legacy public apps vs the newer developer platform/projects), install caps for unverified apps, marketplace listing and certification. Zoom: development vs production credentials, Marketplace review, unlisted apps, the security questionnaire. Atlassian: 3LO apps, the "distribution" toggle, what is needed before sharing, Marketplace vs direct, security requirements. All four have a Composio-managed app.

End the file with: (1) a comparison table across your apps (difficulty, clock 1, clock 2, cost, review trigger), (2) the 5 most surprising findings, (3) your re-check list.
