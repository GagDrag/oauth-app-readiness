# Composio's auth model: how it works for a developer, and where it hurts

_Research worker output, 2026-12-06. All sources checked 2026-12-06 unless a line says otherwise. No Composio docs page shows a "last updated" date: every \`.md\` page has \`last_updated: null\` in its front matter._

## Summary (12 lines)

1. Composio gives each toolkit an **auth config** (how it authenticates). A user's login is a **connected account**, stored under your **user ID**. Users connect through a hosted **Connect Link**.
2. 139 OAuth toolkits have a **Composio-managed app**: no registration, works today, and Composio says it "works in production".
3. Your own app changes four things: the name on the consent screen, scopes beyond Composio's set, a provider quota of your own, and faster polling triggers. Token custody stays with Composio.
4. **A managed app is not always an approved app.** HubSpot's managed app is "still awaiting HubSpot approval". Slack's Legacy app is "not approved" by Slack. Google's managed app has shown "unverified" and "blocked" screens.
5. Switching to your own app means **every existing user reconnects and every trigger is recreated**. Tokens are tied to a client ID and cannot be exported.
6. **Redirect URI: Composio's docs contradict each other.** The white-labeling page says register \`/api/v3/toolkits/auth/callback\`. The Gmail, Slack, GitHub, Shopify and Xero toolkit pages, plus the Google guide, say \`/api/v1/auth-apps/add\`. Both work. You must copy the value your auth config shows.
7. **Hidden Google step:** you cannot get your Google app verified with a composio.dev callback, because Google wants every domain verified. You need a 302 forwarder on your own domain.
8. **Triggers on your own app need extra provider setup** (Slack signing secret, Gmail Pub/Sub, HubSpot app ID). Until then, triggers silently fall back to polling.
9. The toolkit API (\`GET /api/v3.1/toolkits/{slug}\`) needs an API key: all calls returned \`401 Auth_NoAuthProvided\`. The public toolkit pages (\`docs.composio.dev/toolkits/<slug>.md\`) show the same managed/auth data with no key.
10. Of the 548 "bring your own" toolkits, **321 use DCR OAuth** (glossary: "no OAuth app to register"). Only **203** need a classic OAuth2/1 app.
11. Composio's 99 setup guides (composio.dev/auth) are click-paths. None gives approval time, cost, rejection reasons, or what an agent can do. That gap is our product.
12. Community: managed apps miss scopes (Zoom, Outlook To Do, Gmail settings), shared quotas fail (Google Ads), and redirect mismatches occur (Xero). Mostly GitHub issues; Reddit and HN had nothing.

Evidence levels: **docs** = a Composio page says it. **tested** = I ran an unauthenticated call. **community** = a GitHub issue or blog post. **inferred** = my reasoning, with its inputs named.

## Sources

| ID | URL |
|---|---|
| S1 | https://docs.composio.dev/toolkits/managed-auth.md |
| S2 | https://docs.composio.dev/toolkits/managed-auth (HTML; the Slack section is **missing from the .md**) |
| S3 | https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md |
| S4 | https://docs.composio.dev/docs/migration-guide/managed-to-own-app.md |
| S5 | https://docs.composio.dev/docs/authentication/white-labeling-authentication.md |
| S6 | https://docs.composio.dev/docs/migration-guide/slack-legacy-to-standard.md |
| S7 | https://docs.composio.dev/reference/glossary.md |
| S8 | https://docs.composio.dev/docs/authentication.md |
| S9 | https://docs.composio.dev/docs/sessions/connections.md |
| S10 | https://docs.composio.dev/docs/authentication/controlling-scopes.md |
| S11 | https://docs.composio.dev/docs/triggers.md |
| S12 | https://docs.composio.dev/docs/setting-up-triggers/creating-triggers.md |
| S13 | https://docs.composio.dev/docs/setting-up-triggers/custom-oauth-webhooks.md |
| S14 | https://docs.composio.dev/docs/poc-to-prod/avoid-rate-limits.md |
| S15 | https://docs.composio.dev/reference/api-reference/toolkits/getToolkitsBySlug.md |
| S16 | https://backend.composio.dev/api/v3.1/openapi.json (public, 1.1 MB) |
| S17–S22 | https://docs.composio.dev/toolkits/{gmail,slack,hubspot,shopify,xero,github}.md |
| S23–S30 | https://composio.dev/auth/{googleapps,gmail,github,slack,slack_custom,hubspot,shopify,xero} |
| S31 | https://docs.composio.dev/docs/sessions.md |
| S32 | https://docs.composio.dev/docs/toolkits.md |
| S33 | https://docs.composio.dev/docs/setting-up-triggers/troubleshooting.md |
| S34 | https://composio.dev/blog/composio-may-2026-security-incident |

## 1. Terms

| Term | Definition (two lines max) | Evidence |
|---|---|---|
| OAuth app | The registration at the provider (client ID and secret, redirect URI, scopes, name and logo). In Composio's docs "app" means this, not a catalog App. | docs S3 ("'app' means the OAuth app you or Composio register with the provider") |
| Managed app | An OAuth app Composio registered and maintains. You skip the portal, credentials, redirect URIs and app review. It is shared with other Composio customers. | docs S3, S7 ("Composio Managed Auth … requires no setup") |
| Auth config | A per-toolkit blueprint: auth method (OAUTH2, API_KEY, BEARER_TOKEN, BASIC), scopes, credentials. ID prefix \`ac_\`. A session creates one automatically when needed. | docs S7, S8 |
| Custom auth config | An auth config that uses your own OAuth app, API key or other credentials. It is used only when you pass its ID in the session's \`authConfigs\`. | docs S3 |
| Connected account | One user's stored credentials for one toolkit, linked to a user ID. Composio refreshes the tokens. ID prefix \`ca_\`. | docs S7, S32 |
| Connect Link | Composio's hosted page where the user authorizes a toolkit. Returned as \`redirect_url\` from \`session.authorize()\` or \`connectedAccounts.link()\`. Host stays \`connect.composio.dev\`, even with branding. | docs S7, S5 |
| Session | Ties together one user ID, the available toolkits, auth configs and connected accounts, and exposes \`tools()\` and \`authorize()\`. The glossary calls it "ephemeral, immutable". The sessions page says to store and reuse it across turns. | docs S7, S31 (small inconsistency) |
| User ID | Your own ID for the person the agent acts for. Connections are isolated per user ID. Use a stable ID such as your database ID. | docs S7, S8 |
| Toolkit | A set of tools for one external service (\`gmail\`, \`slack\`). One App (for example Notion) can have several toolkits (\`notion\`, \`notion_mcp\`) that never share a connection. | docs S7 |
| Scopes | The permissions an OAuth toolkit grants. Composio requests a default set per toolkit. On a managed app you can only choose within what Composio's app can request. | docs S10, S3 |
| Triggers | Event sources that send payloads to your app. **Realtime** means the provider pushes. **Polling** means Composio checks, every 2 minutes by default. A trigger instance belongs to one connected account. | docs S7, S11, S4 |
| DCR OAuth (extra) | Dynamic Client Registration, used by many Provider MCP toolkits: "there is no OAuth app to register". | docs S7 |

## 2. Managed vs own app: what changes

| Dimension | Managed app | Your own app | Evidence |
|---|---|---|---|
| Consent screen | Shows Composio's app. Connect Link branding (logo, title) does **not** change the provider's consent screen. | Shows your app name. | docs S3, S5 ("The provider's consent screen gets its app identity from the OAuth credentials") |
| Scopes | Default set. You can adjust only "within what Composio's app is set up to request". For HubSpot you can only remove optional scopes. For Gmail, the default \`scopes\` value "doesn't list the scopes Google has approved for Composio's managed OAuth app". | Any scope your app is approved for. | docs S3, S19, S10 |
| Rate limits | "Some provider limits apply per OAuth app", and these are shared with other customers. Gmail FAQ: "you share that quota". | Your own provider quota; you can ask the provider for more. | docs S3, S14, S17 |
| Triggers | Composio manages webhook ingress. Gmail triggers use webhooks on managed auth. | Some realtime triggers need you to register Composio's ingress URL on your app (\`requires_webhook_endpoint_setup\`). Until then they poll, with a \`fallback_reason\`. HubSpot triggers need each user's own app ID and developer API key. | docs S13, S17, S19 |
| Polling | Default interval 2 min. | S3 lists "You need faster polling triggers" as a reason to own the app. **NOT FOUND:** any number for the managed vs own polling interval. Checked S3, S11, S12, S33. | docs S12 |
| Token custody | Composio stores and refreshes. | Same: "not token custody". | docs S3, S4 |
| Production use | "A Composio-managed app works in production." | Recommended "for higher volume". | docs S3 |
| Approval status | **Varies.** HubSpot's managed app shows "Connecting an unverified app" because it is "still awaiting HubSpot approval … no concrete ETA". Slack Legacy is not approved. | Your problem: you must get it reviewed. | docs S19, S2 |

**Slack's two managed apps** [docs S2, S6, S18]:

| App | \`managed_app_id\` | Approved by Slack | Rate limits | Triggers |
|---|---|---|---|---|
| Standard | \`ma_dyXxx6Il7ZK_\` | Yes, no Marketplace warning | Higher | All except the 4 message triggers: \`SLACK_CHANNEL_MESSAGE_RECEIVED\`, \`SLACK_DIRECT_MESSAGE_RECEIVED\`, \`SLACK_RECEIVE_BOT_MESSAGE\`, \`SLACK_RECEIVE_MESSAGE\` |
| Legacy | \`ma_aF51zqFNTs79\` | No: users see "This app isn't listed in the Slack Marketplace" | Lower | All |

- Advice: use Standard unless you react to new messages. If you need message triggers *and* your own name, use your own Slack app. [docs S2]
- Legacy to Standard is a full migration: new auth config (\`managed_app_id\` can't be changed), reconnect every user, recreate triggers. [docs S6]
- Workspaces with "Require approved apps" make members request admin approval. [docs S18]
- Docs say to read the IDs from \`composio_managed_auth\` rather than hard-code them. The Python and TS SDKs don't return that field yet. [docs S6]

## 3. Moving to your own app

### Steps (from S4, the migration guide)
1. Register an OAuth app at the provider: name, logo, support details, scopes. "Start provider verification early … Google … review can take weeks." [docs S4]
2. In the dashboard, create an auth config: OAuth2, enable **Use your own developer credentials**, then enter client ID, secret and scopes. Copy the **Redirect URI** from the form into the provider's list; "The two values must match exactly." [docs S4]
3. Route new connections: pass \`authConfigs: {toolkit: "ac_..."}\` per session. Pick the config per user (own app for new or reconnected users, managed for the rest). Store that choice yourself. [docs S4]
4. Reconnect existing users with a Connect Link on the new config, **using the same user ID**. [docs S4]
5. Recreate each trigger on the new connected account, keep a map from old to new trigger ID, and disable the old trigger (don't delete it) until events flow. Expect duplicates while both run. [docs S4, S6]
6. Retire in this order: optionally revoke the upstream token, delete old triggers, delete managed accounts. [docs S4]

### Redirect / callback URL
- **Documented value:** \`https://backend.composio.dev/api/v3/toolkits/auth/callback\`. Also set it explicitly as \`oauth_redirect_uri\` in the auth config. "Some toolkit defaults use the supported legacy callback \`/api/v1/auth-apps/add\`; don't rely on a default that differs from your provider registration." [docs S5]
- **Contradiction:** the Gmail, Slack, HubSpot, Shopify, Xero and GitHub toolkit pages all tell you to register \`https://backend.composio.dev/api/v1/auth-apps/add\` [docs S17–S22]. So do composio.dev/auth/googleapps, /gmail and /slack_custom [docs S23, S24, S27]. composio.dev/auth/hubspot uses v3 [docs S28]. The GitHub guide says its screenshot shows v1 and the current docs say v3, so "use the redirect URI that your current Composio Auth Config shows" [docs S25].
- **Custom domain:** **none** in Composio Cloud. "Branding doesn't change its \`connect.composio.dev\` host … doesn't provide a CNAME or a self-hosted Connect Link." Only BYOC uses your own hostname. [docs S5]
- **Callback forwarder:** you can register your own HTTPS endpoint that returns a \`302\` to the Composio callback with the query string unchanged. Limits [docs S5]:
  - Only "if the toolkit and provider support a custom redirect URI".
  - Only for providers that return the code in a GET query.
  - The browser still visits backend.composio.dev, so it doesn't hide Composio.
  - Your endpoint sees \`code\` and \`state\`, so you must turn off query logging.
- **Why the forwarder matters for Google:** "Google requires you to verify every domain on your OAuth client in Search Console, and this Composio callback puts composio.dev on the client, which you can't verify." Leave Authorized JavaScript origins empty. [docs S23, S24]
- **Broken link:** S23 sends readers to \`white-labeling-authentication#use-a-callback-url-on-your-own-domain\`, which promises "Express and Cloudflare Worker versions, a test command". That anchor and those samples are **not on the current page** [tested: fetched the HTML, searched for the anchor and "Express" / "Cloudflare Worker", none found].
- **Two different callbacks:** the provider \`redirect_uri\` and your app's \`callbackUrl\`. Changing one doesn't change the other. Treat \`status=success\` on the callback as a hint, not proof; check \`ACTIVE\` on your server. [docs S5]

### What breaks
- **Every existing user must reconnect.** Tokens belong to one client ID, and managed tokens can't be exported ("API responses redact credential fields"). [docs S4]
- **Triggers** belong to the connected account, so they are recreated with new trigger and connected-account IDs. Anything matching on old IDs breaks. [docs S4]
- Changing scopes affects only new connections; existing users keep old scopes until they reconnect. [docs S10]
- Disabling an account disables its triggers. "Re-enabling the account does not automatically re-enable those triggers." [docs S33]
- One OAuth app can serve at most one Composio project, because of the webhook ingress. [docs S13]

### Precedence (which connection a session uses) [docs S9]
1. The \`connectedAccounts\` override.
2. The \`authConfigs\` override (finds or creates a connection on that config).
3. An auth config previously created for this toolkit.
4. A new auth config on Composio managed auth.
5. Otherwise, an error if no managed scheme exists.

If a user has several accounts, the most recently connected one wins. Toolkits not listed in \`authConfigs\` stay on managed auth. [docs S3]

## 4. The toolkit API

**Unauthenticated calls** [tested, curl without headers, 2026-12-06 ~15:33 UTC]:

| Call | Result |
|---|---|
| \`GET /api/v3.1/toolkits/gmail\`, \`/api/v3.1/toolkits\`, \`/api/v3.1/toolkits/categories\`, \`/api/v3/toolkits/gmail\`, \`/api/v3/toolkits?limit=1\`, \`/api/v3.1/auth_configs\`, \`/api/v3.1/tools?toolkit_slug=gmail\`, \`/api/v3.1/triggers_types?toolkit_slugs=gmail\` | \`HTTP 401\` \`{"error":{"message":"No authentication provided","code":906,"slug":"Auth_NoAuthProvided","status":401,"request_id":"…","suggested_fix":""}}\` |
| \`GET /api/v1/apps/gmail\`, \`/api/v2/apps/gmail\` | \`HTTP 410\` \`{"error":"This endpoint is no longer available. Please upgrade to v3 APIs. "}\` |
| \`GET /api/v3.1/openapi.json\`, \`/api/v3/openapi.json\` | \`HTTP 200\`, public |

- v3.1 toolkit calls return header \`x-middleware-rewrite: /api/v3/toolkits/...\`, so v3.1 is served by the v3 handler for these paths. [tested]
- **No endpoint works without a key.** Every operation on all 97 paths in the v3.1 OpenAPI spec declares an API-key security requirement (\`x-api-key\` or \`x-user-api-key\`). [tested: parsed S16]

**No-key alternative:** each toolkit page \`https://docs.composio.dev/toolkits/<slug>.md\` starts with \`**Auth:** OAUTH2, S2S_OAUTH2\`, \`**Composio-managed OAuth available?** Yes|No|N/A\`, the tools count, the triggers count and the version. Its FAQ gives the default scopes in prose. I read this line for all 687 OAuth toolkits; it agreed with S1 in every case. [tested]

**Response shape of \`GET /api/v3.1/toolkits/{slug}\`** [docs S15, matches S16]:
\`\`\`
slug, name: string
type: "native" | "custom"; toolkit_type: "api" | "mcp"; enabled: boolean
instant?: {supported: true}
composio_managed_auth_schemes?: string[]   // e.g. ["OAUTH2"]; contains the OAuth mode => Composio provides the app (S1)
composio_managed_auth: [{                    // one per managed app, default first
  managed_app_id, is_default, mode,
  scopes: {available: string[]},             // the "scope ceiling" of the managed app
  user_scopes?: {available: string[]}        // Slack only
}]
auth_config_details?: [{
  mode: "OAUTH2"|"OAUTH1"|"API_KEY"|...; name; auth_hint_url: string|null
  required_scopes: string[]                  // always requested (e.g. offline_access, whoami)
  all_scopes: string[]|null                  // whole scope catalog; null = no catalog
  fields: { auth_config_creation: {required: Field[], optional: Field[]},
            connected_account_initiation: {required: Field[], optional: Field[]} }
  // Field = {name, displayName, type, description, required, default?, is_secret?, user_visible, legacy_template_name?}
  proxy?: {base_url}; is_connection_revoke_supported: boolean
  deprecated_auth_provider_details?: {authorization_url, token_url}  // "might break post Aug 31 2025"
}]
auth_guide_url: string|null; docs_url: string|null; base_url?: string
meta: {created_at, updated_at, description, logo, app_url, categories[{name,slug}], triggers_count, tools_count, version, available_versions[]}
get_current_user_endpoint?, get_current_user_endpoint_method?, is_local_toolkit (deprecated, always false), deprecated{...}
Errors 400/401/404/500: {error:{message, code, slug, status, request_id?, suggested_fix?, errors?}}
\`\`\`
- **"Default scopes" is not one field.** There is \`required_scopes\` (always added), \`composio_managed_auth[].scopes.available\` (the managed ceiling) and \`all_scopes\` (the catalog). The actual default set appears only in prose on the toolkit pages. [docs S15, S10, S17] For Google, \`available\` is *not* Google's approved list. [docs S10]
- Related endpoints (all need a key; marked experimental): \`GET /toolkits/{slug}/scopes\` returns \`{auth_scheme, toolkit_version, scopes:[{scope, description, deprecated, grantable_when, implied_by}]}\`. Also \`POST /toolkits/{slug}/scopes/recommended\`. [docs S16, S10]

## 5. Composio's own setup guides: what they cover and what they leave out

composio.dev/auth lists **99 guides** [tested: counted \`/auth/<slug>\` links]. None shows a published or updated date. **NOT FOUND:** dates, checked the page HTML of S23–S30.

| Guide | Covers | Leaves out / problems |
|---|---|---|
| googleapps (S23), 5 min | GCP project, consent screen, client, redirect (**v1**), test vs production. Warns: "Testing apps lose access after seven days". Warns that restricted scopes need verification and "an annual security assessment". Explains the own-domain forwarder. | No time for verification. No assessment cost. No rejection reasons. Nothing on what an agent can do. |
| gmail (S24) | Same, plus "Moving to production does not itself complete verification" and "Testing and eligible internal apps can qualify for exceptions". | Same gaps. |
| github (S25), 7 min | OAuth App form, Device Flow, secret shown once, scopes. | Leftover AI-draft text ("follows the GitHub and Composio flow shown in **your screenshots**"). The example app is named \`composio_github_connector\` with homepage \`https://composio.dev/\`. Nothing on GitHub Marketplace or org approval (the toolkit page S22 does cover org approval). |
| slack (S26), 2 min | **Managed auth only**, despite the migration guide linking it as the "step-by-step guide" for your own app. | Own-app steps are in a separate guide, slack_custom (S27), which uses the **v1** callback. A keyword scan of S27 found no mention of Marketplace review, distribution or approval. |
| hubspot (S28), 3 min | Developer account, "public app", **v3** callback, base URL. | No mention of the "unverified app" warning (which S19 explains), Marketplace listing, or review. |
| shopify (S29), 3 min | Dev Dashboard app, Release, the IP allowlist with 4 Composio IPs. Notes "Some types of customer data require separate approval" and "Shopify is rolling out required allowlists". | No time or process for protected customer data approval. No App Store review. |
| xero (S30), 3 min | App registration, redirect "copy from Composio", scopes. | No mention of any Xero connection limits or certification. *(Xero's own rules not checked here: provider workers cover that.)* |

**Pattern:** the guides answer "which buttons to press". None answers how long approval takes, what it costs, why apps get rejected, which steps an agent could do, or how sure each claim is [inferred from reading all 8]. Quality is uneven:
- The redirect URI conflicts between guides.
- One guide has a dead anchor.
- The GitHub guide has AI-draft residue.
- The Slack link points to the wrong guide.
- Shopify's toolkit page says "The default Shopify OAuth app may be under review or expired", but S1 lists Shopify as bring-your-own. [docs S20, S1]

## 6. What goes wrong in practice (community)

Found by a sub-agent. I re-opened 11 of the issues with \`gh issue view\` and confirmed title, state, dates and the quote. Marked ✔ below.

**Managed app limits**
- ✔ Google Ads: the shared developer token returns 429. Staff: "managed-auth usage shares that quota". Closed not planned (2026-08-18). https://github.com/ComposioHQ/composio/issues/4169
- ✔ Google Ads: \`DEVELOPER_TOKEN_PROHIBITED\` on Composio's GCP project, "Our credentials have expired". Closed 2026-05-10; the sub-agent reports a recurrence on 2026-07-22 (not re-checked). https://github.com/ComposioHQ/composio/issues/3066
- ✔ X/Twitter: managed connections showed ACTIVE, but every call failed with 403, because Composio's app had no paid X API access. X is now bring-your-own in S1. https://github.com/ComposioHQ/composio/issues/4190
- ✔ The managed Zoom app can't request \`webinar:write\`. Not planned. https://github.com/ComposioHQ/composio/issues/4253
- ✔ The managed Outlook app lacks To Do scopes, so those tools always 401. Open. https://github.com/ComposioHQ/composio/issues/5033
- ✔ Gmail \`gmail.settings.basic\` is not approved for the managed app: "We're currently working to get … approved". https://github.com/ComposioHQ/composio/issues/4062
- Calendly and Asana: derived scopes are rejected by the bundled app. https://github.com/ComposioHQ/composio/issues/4392 (not re-checked)
- Reddit managed app: "invalid client id" incident, fixed 2026-07-29. https://github.com/ComposioHQ/composio/issues/3930 (not re-checked)

**Google unverified / blocked**
- ✔ Managed Google auth showed "Google hasn't verified this app" and "This app is blocked" (2025-12-07). https://github.com/ComposioHQ/composio/issues/2232
- ✔ Narrowing managed Drive scopes to \`drive.readonly\` gives "app blocked"; the only route is your own app. https://github.com/ComposioHQ/composio/issues/3281
- ✔ A developer doing their own GCP verification plus CASA asked Composio for its justification text (2025-09). https://github.com/ComposioHQ/composio/issues/1887

**Redirect URI**
- ✔ Xero: "Invalid redirect_uri" although the URI matched what Composio showed (v1). Closed with no confirmed root cause. https://github.com/ComposioHQ/composio/issues/2999
- ✔ Users were unsure what to put in the Redirect URI field; staff gave the v1 URL (2025-03). https://github.com/ComposioHQ/composio/issues/1496
- No community report of a mismatch that names the v3 URL. [community, NOT FOUND, as reported by the sub-agent]

**Reconnects and status**
- Composio's May 2026 security incident: "Revoked the access tokens we could across ~100 toolkits … your customers will have to reconnect." ✔ (quote re-checked) [community/first-party blog S34]
- \`refresh()\` on an ACTIVE account broke it. Accounts showed ACTIVE while calls failed (2025-09). https://github.com/ComposioHQ/composio/issues/1914 (not re-checked)
- An ACTIVE Gmail connection returned 403 for insufficient scope, and reconnecting reused the old config. https://github.com/rome-os/rome/issues/1573 (downstream, not re-checked)

**Triggers**
- Thin. A GitHub poll trigger was never scheduled on a managed config (https://github.com/ComposioHQ/composio/issues/4313). A Calendar trigger returned 401 (https://github.com/ComposioHQ/composio/issues/1740). Neither re-checked.

**Not found:** Reddit and Hacker News had no relevant threads. X and Stack Overflow were not searched. A Discord answeroverflow thread returned HTTP 429. Evidence comes mostly from GitHub issues, which favour detailed bug reports. [community, sub-agent search log]

## 7. Data file

\`docs/research/composio-toolkits.json\`: 687 entries \`{name, slug, managed, auth}\`, plus \`source\`, \`fetched\` and \`counts\`.
- Counts: **139 managed, 548 bring-your-own**, matching the page headings. No duplicates. Every link slug equals the upper-case slug lower-cased. [tested]
- \`auth\` is an extra field taken from each toolkit page's **Auth:** line.
- The 548 split into:
  - **321** DCR only (Provider MCP toolkits, no OAuth app to register per S7)
  - **203** OAUTH2 or OAUTH1 (a classic "register your app")
  - **24** S2S_OAUTH2 / API_KEY only. **NOT FOUND:** a Composio definition of \`S2S_OAUTH2\`; I searched S7, the programmatic auth configs page, and llms-full.txt.

## Contradictions with docs/problem.md

1. "Composio already owns an **approved** OAuth app" for 139 toolkits: **not always.** HubSpot's managed app is awaiting approval, Slack Legacy is unapproved, and Google managed showed unverified screens. [docs S19, S2; community #2232]
2. "548 OAuth toolkits have no managed app at all" is true, but **321 of them are DCR**, where nobody registers an app. The real "bring your own app" pool is about 203 (+24 S2S). [tested]
3. The redirect URI \`…/api/v3/toolkits/auth/callback\` is right per S5. But most Composio toolkit pages and guides still say \`…/api/v1/auth-apps/add\`. Developers will meet both.
4. problem.md misses **Google domain verification**: with the Composio callback you can't finish Google verification. You need an own-domain forwarder.
5. problem.md says triggers "must be recreated". In addition, **your own app may need webhook setup at the provider**, or triggers silently poll.
6. TASK.md says "check … \`composio_managed_auth_schemes\`". That needs an API key. The public toolkit \`.md\` pages give the same yes/no without a key.

## What this means for the product

- **Our guide starts where Composio's guide stops.** Their 99 guides cover the click-path. We should add time to approval, cost, review and rejection risk, the agent/human split, and evidence per claim, and link to their guide for the clicks.
- **Model "managed app" as a status, not a yes/no.** Managed and approved; managed but unverified (HubSpot); managed with known scope gaps (Gmail settings, Zoom webinars, Outlook To Do); no managed app; DCR (no app needed). Each needs its own advice.
- **Treat "switch later" as a real cost.** Every user reconnects and every trigger is recreated. The guide should say "if you will need your own app, start provider review now", with the review clock as the deadline.
- **Flag the redirect URI and Google domain trap per app.** Tell users to "copy the URI your auth config form shows", and add the own-domain forwarder step to any Google guide aimed at verification.
- **Use the public toolkit \`.md\` pages and our JSON as the live-generation seed.** They give managed status, auth schemes, default scopes and FAQ gotchas with no API key, so the agent can classify any of the 687 OAuth toolkits instantly.

## Open questions for Composio

1. Which callback is canonical now, v1 \`/api/v1/auth-apps/add\` or v3 \`/api/v3/toolkits/auth/callback\`? Will the toolkit pages and composio.dev/auth guides be aligned?
2. Is there a public (no-key) toolkit metadata endpoint, or are the \`.md\` pages the supported way?
3. Which managed apps are approved or verified by their provider, and with which scopes? Could \`composio_managed_auth\` expose a \`provider_review_status\`?
4. What are the polling intervals and limits on managed vs own apps ("faster polling triggers")?
5. Which provider quotas are actually shared per managed app, and how close are they to the limit?
6. Is there any plan for token migration from a managed app to a customer's own app (for example a provider-side app transfer)? Or is reconnecting the only path?
7. The \`#use-a-callback-url-on-your-own-domain\` anchor and the Express/Worker samples it promises: where did they go?
8. What is \`S2S_OAUTH2\`, and does it need a provider app?

## Re-checked before finishing (2026-12-06, ~15:49 UTC)

I re-fetched each URL and searched for the exact phrase. All passed; nothing needed downgrading.
1. S1 managed-auth.md: headings "(139)" and "(548)" present.
2. S5 white-labeling: the v3 callback sentence, the "legacy callback \`/api/v1/auth-apps/add\`" sentence, and "A 302 forwarder does not hide Composio" all present.
3. S24 composio.dev/auth/gmail: \`auth-apps/add\` and "you can’t verify composio.dev" present.
4. S19 hubspot.md: "still awaiting HubSpot approval" and "no concrete ETA" present.
5. S3 managed vs custom: "shared with other Composio customers" and "You need faster polling triggers." present.
6. S15 getToolkitsBySlug: \`composio_managed_auth_schemes\`, \`required_scopes\` and \`x-api-key\` present.
7. S13 custom OAuth webhooks: "creates these triggers as polling triggers" and "at most one Composio project" present.
8. S7 glossary: "there is no OAuth app to register" present.
9. S20 shopify.md: "may be under review or expired" present.
10. Unauthenticated \`GET /api/v3.1/toolkits/gmail\`: still \`401 Auth_NoAuthProvided\`.
11. 11 GitHub issues via \`gh issue view\`, plus the S34 blog quote: all confirmed.
