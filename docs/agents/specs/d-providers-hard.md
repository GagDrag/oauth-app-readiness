# Research: provider deep dives, heavy review

## Context
This repo (C:/Users/Eronix/Code/Composio-Task) is a take-home for Composio (APM, integrations). We are building a website with "OAuth app readiness guides": for a given app (Gmail, Slack, ...) a developer learns how hard and how long it is to get their own OAuth app set up and approved, which steps an agent can do, and how well each claim is supported. Read docs/TASK.md and docs/problem.md first (5 minutes).

You are a research worker. The master session merges your result with others.

## Rules
- Use the skill mattpocock-skills:research. Primary sources first (official provider docs), then community reports. You may use your own sub-agents; check their output yourself before you rely on it.
- Today is 2026-12-06. Docs change: prefer what the live page says today over what you remember, and note a page's own "last updated" date when it has one.
- Deliverable: write docs/research/providers-hard.md. Do not edit any other file. Do not commit, branch or push: the master commits.
- Do not create accounts, log in anywhere, accept terms, pay, or enter any credential. Read-only web research plus unauthenticated HTTP calls only.
- Every factual claim gets a source URL, an evidence level and the date checked. Unknown means you write NOT FOUND and where you looked. A guess presented as a fact is the worst possible outcome here: the product is graded on "sound judgment about evidence".
- Plain words, short sentences, no filler. Start the file with a summary of at most 12 lines.
- Before you finish, re-open at least 5 of your cited URLs and confirm each really supports the claim you attached to it. Fix or downgrade what fails, and list what you re-checked at the end of the file.
- Report with worker_done: 5 to 10 lines with the main findings, anything that contradicts docs/problem.md, and decisions the master must take.

## Task
Research what it takes to create an OAuth app and get it approved for production at each of these providers: Google (Gmail and Drive: non-sensitive vs sensitive vs restricted scopes, brand verification, CASA security assessment), Meta (Instagram and Facebook Login: app review, business verification, access levels), LinkedIn (open products vs partner programs), X (API tiers and their prices, OAuth 2.0 app setup).

Fill the shape in docs/research/_guide-template.md once per app, in the one file docs/research/providers-hard.md. Depth matters more than polish: these become the hand-verified seed guides the live agent is later scored against.

Focus on what a developer cannot easily learn from one doc page:
- the real time to production approval (official statement AND what people report), and what makes it shorter or longer;
- limits before approval (user caps, own-workspace-only, warning screens);
- the exact assets a reviewer asks for;
- common rejection reasons and the appeal path;
- whether app creation can be automated (API, CLI, manifest) and what stops an agent (CAPTCHA, 2FA, payment, ID documents).

Notes: these are the apps where a wrong time or cost estimate hurts most, so give ranges with both an official source and community reports, and say plainly when the two disagree. Google: testing mode (100 test users, 7-day refresh token expiry), the unverified-app screen, the 100-user cap, verification timelines by scope tier, CASA tiers, current assessor prices and yearly re-assessment, the demo video and domain verification requirements, internal (Workspace) apps as the escape hatch, limited-use policy. Meta: standard vs advanced access, app review per permission, business verification, screencast requirements, test users and roles, data use checkup. LinkedIn: which products are self-serve (Sign In with LinkedIn, Share) and which need partner approval (Marketing, Community Management, Sales Navigator and so on), and typical rejection. X: current tiers and prices, what the free tier allows, app and project setup, OAuth 2.0 PKCE settings, any review. Gmail, Instagram, Facebook and LinkedIn have a Composio-managed app. X does not.

End the file with: (1) a comparison table across your apps (difficulty, clock 1, clock 2, cost, review trigger), (2) the 5 most surprising findings, (3) your re-check list.
