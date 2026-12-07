# Mini red-team: 10 unfamiliar apps through the live flow

Run on 7 Dec 2026 from main at 6ee0d5f, on a local stack (Worker and site by `npm run dev`, the agent function by `fn/serve.ts` with the real model), driven by Playwright Chromium the way an evaluator would use the site: type into "App name or URL", press "Get the guide", watch. Turnstile used Cloudflare's test keys. Nothing touched the live site.

## The 10 inputs, chosen before any run

None is in `data/batch/list.json` or `data/guides`. Composio status is from `docs/research/composio-toolkits.json`.

| # | Typed as | App | Composio | Why it is in the list |
|---|---|---|---|---|
| 1 | `Basecamp` | Basecamp | managed | A plain managed app, the easy case: does the agent get the common path right? |
| 2 | `Twitch` | Twitch | managed | Managed, with a developer console plus 2FA and a separate verification for some scopes |
| 3 | `Webex` | Webex | managed | Managed; an enterprise app with an integration review for public apps |
| 4 | `Pinterest` | Pinterest | managed | Managed; a well-known app with tiered API access (trial, then standard after review) |
| 5 | `https://vimeo.com` | Vimeo | own app needed | Typed as a URL; the developer needs their own app; API access tiers |
| 6 | `Kroger` | Kroger | own app needed | Docs heavy on JavaScript (developer.kroger.com is a single-page app); a public API plus a partner tier |
| 7 | `freee` | freee | own app needed | Non-US, docs mostly in Japanese; a lower-case brand name an evaluator might type |
| 8 | `Beeminder` | Beeminder | own app needed | Small and obscure; a short API doc with OAuth-style client registration |
| 9 | `Strava` | Strava | not in Composio | Not in Composio at all; a well-known OAuth API with a capped first stage (athlete limit) and a review to lift it |
| 10 | `https://www.etsy.com` | Etsy | not in Composio | Typed as a URL; not in Composio; a personal-access-then-commercial-access review |
