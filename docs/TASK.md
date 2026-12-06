# The task (Composio, APM Integrations take-home)

Source: https://composio.notion.site/APM-Integrations-Take-home-Assignment-3f9f261a6dfe81489ee5e3643151f9d6 (fetched 2026-12-06 via Notion's API; the page is JS-only, so WebFetch shows nothing).
Email: "Next Steps with Composio | Short Technical Assessment [APM - integrations]", Ashby, 4 Dec 2026 16:42 IST. "Typically takes 6-8 hours." Submit at https://forms.gle/uHLgNSe7C8GtqE3w8 (Google sign-in needed; I could not read its fields). **No deadline stated.**

## In plain words

An AI agent builder wants their users to connect an app (Gmail, Slack, HubSpot...). For that, the builder often has to create an **OAuth app** at the provider (client ID + secret, redirect URL, scopes, logo, privacy policy) and sometimes get it **reviewed/approved** (Google security assessment, Meta app review, Slack Marketplace...). Nobody knows up front whether that takes 1 hour or 6 weeks.

Build a **working website** where a developer:
1. Picks an app from a **library of guides** (goal is 100; demo a few varied ones), or
2. **Types any app name/URL** and an **agent researches it live** and writes a shareable guide.

Each guide must answer: how hard, how long (incl. approval wait), what requirements and gotchas, **what an agent can do for you vs what you must do yourself**, and what to do when blocked. Be honest about evidence: what was **tested**, what **docs say**, what is **uncertain**.

## How Composio fits (checked in docs, 2026-12-06)

- Composio offers **managed OAuth apps** for 139 toolkits (GitHub, Gmail, Slack, HubSpot, Notion, Salesforce, Zoom...): devs can start with no OAuth app of their own. 548 OAuth toolkits are **bring-your-own** (Shopify, Xero, DocuSign, Twilio...).
- Even for managed ones, devs move to their **own OAuth app** for production: their own branding on the consent screen, scopes Composio's app isn't approved for, their own quotas.
- Own app = register at the provider, set redirect URI `https://backend.composio.dev/api/v3/toolkits/auth/callback`, then in Composio create an **auth config** ("Use your own developer credentials": client ID, secret, scopes) → `ac_...` ID. "Complete any provider verification or publishing requirements before offering it to customers."
- Check per toolkit: the toolkit endpoint's `composio_managed_auth_schemes`.

## What they grade (their words)

"Understanding of the developer's problem, useful guidance, sound judgment about evidence, and thoughtful use of agents."

## Must ship

1. Working experience on a few real apps with **different** setup challenges + **live generation** for an unfamiliar app they type in front of you.
2. A **sample checked** against real sources / setup attempts: what we learned, corrected, could not verify.
3. **Link to the live site + source repo + short README** (setup, key decisions, limitations). **No credentials in the repo.**

Not needed: paid accounts, completed approvals, production-ready product, all 100 guides.

## Verbatim

APM Integrations - Take-home Assignment
  ## Problem
  A developer building an AI agent wants their users to connect an app. Before they can launch, they may need to create an OAuth app with the provider and get it approved.
  Today, developers piece together documentation, work through unfamiliar setup flows, and email providers to understand the requirements. It can be hard to tell whether setup will take an hour or involve weeks of waiting, how much work is needed, or what might block approval.
  Help developers understand that path and make progress on it. They should be able to look up an app, get a guide they can use and share, and know what to do next.
  ## Your assignment
  Build a working experience that gives developers and agent builders clear, actionable guidance for setting up an OAuth app and getting it approved. A developer should know where to start, what to do next, how much time and effort to expect, and how to proceed when they hit a blocker.
  The goal is a library of ready-to-use guides for 100 apps that support OAuth. A developer should also be able to submit the name or website of an app they are interested in. An agent should investigate that app and generate a shareable guide in real time, including for apps outside the existing library.
  For this take-home, demonstrate a few varied apps and this live generation flow. You do not need to produce all 100 guides.
  A developer using your result should understand:
  - How easy or difficult it is to get their OAuth app ready for use.
  - The likely time and effort involved, including any wait for approval.
  - The requirements and nuances that could affect their setup.
  - What an agent can do for them and where they need to take over.
  Use agents to investigate and attempt as much of the setup process as practical. Let what they discover shape the guidance. Be clear about what you tested, what sources support, and what remains uncertain.
  You decide the approach, format, and implementation. The result should be useful enough for a developer to follow and share without you explaining it.
  ## Start by understanding the problem
  Understand what a provider OAuth app is and how it relates to a developer's integration and their users' connections. The [managed OAuth app directory](https://docs.composio.dev/toolkits/managed-auth) is a good starting point.
  We care about what you learn and the product decisions you make from it. Choose a focused scope and explain why it addresses the developer's problem.
  ## Show us that it works
  1. Demonstrate the experience on a few real apps with different setup challenges. Be ready for us to submit an unfamiliar app and watch the agent generate its guide live.
  1. Check a sample of the guidance against real sources or setup attempts. Show what you learned, corrected, or could not verify.
  1. Submit a link to the working experience and a source repository. Include a short README with setup instructions, your key decisions, and limitations.
  We will look for understanding of the developer's problem, useful guidance, sound judgment about evidence, and thoughtful use of agents.
  Budget 6 to 8 hours. A focused working slice is enough. You do not need paid accounts, completed provider approvals, or a production-ready product. Keep credentials out of the submission.
