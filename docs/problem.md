# The developer's problem, in one screen

_Written 2026-12-06 from the brief (docs/TASK.md) and Composio's docs: [authentication](https://docs.composio.dev/docs/authentication), [managed OAuth apps](https://docs.composio.dev/toolkits/managed-auth), [managed vs custom auth](https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app), [move to your own OAuth app](https://docs.composio.dev/docs/migration-guide/managed-to-own-app), [white-labeling](https://docs.composio.dev/docs/authentication/white-labeling-authentication)._

A developer building an agent wants their user to click "Connect Gmail". Behind that button sits an **OAuth app**: a registration at the provider with a client ID and secret, a redirect URL, a list of scopes, and the name and logo the user sees on the consent screen. Somebody has to own that registration, and the provider decides who may use it.

Three things make this painful.

1. **The cost is hidden and varies wildly.** A GitHub OAuth app takes minutes. Gmail with restricted scopes can mean weeks of review and a paid security assessment. The developer learns which one they are facing only after reading many doc pages, or after a rejection.
2. **Two finish lines get mixed up.** "I can connect my own test account" is often minutes away. "Any stranger can connect" may need review, verification, or lifting a user cap. Provider docs mostly describe the first. Launches stall on the second.
3. **The work is three different kinds of work.** Clicking through a developer portal (an agent can often do it), things only a person or company can supply (legal entity, verified domain, privacy policy, demo video, payment), and waiting on the provider. Nobody labels which step is which.

## Where Composio sits

- For 139 OAuth toolkits Composio already owns an approved OAuth app (a **managed app**). The developer skips registration and review and connects a test account today.
- A managed app is shared: provider rate limits are shared with other Composio customers, the consent screen shows Composio's app, and scopes are limited to what Composio's app requests. 548 OAuth toolkits have no managed app at all (Shopify, Xero, X).
- Moving to **your own OAuth app** means: register at the provider, paste Composio's redirect URI exactly, create an **auth config** with your client ID, secret and scopes, pass its `ac_...` ID in the session.
- The catch that sets the deadline: tokens belong to a client ID, so **every existing user must reconnect** when you switch, and their triggers must be recreated. Composio's own advice is to submit for provider review early and keep users on the managed app until approval.

## What the developer actually needs to know

1. Can I start today, and with what limits?
2. What stands between me and production, and how long does it take?
3. Which steps can an agent do, which need me, and which are just waiting?
4. How far can I trust each of these statements?

Composio already links click-by-click setup guides per provider (composio.dev/auth/<toolkit>). So the gap is not "which button to press". It is time, effort, approval risk, the agent/human split, and honest evidence.
