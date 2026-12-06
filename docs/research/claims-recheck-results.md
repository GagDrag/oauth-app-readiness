# Re-check results: the 15 riskiest research claims

_Checked 2026-12-06 by an independent worker. Every settling URL was opened on 2026-12-06 with plain unauthenticated HTTP (curl or WebFetch). No logins, no accounts. Source rows: [claims-to-recheck.md](claims-to-recheck.md)._

## Summary

- **Confirmed: 6** (5, 7, 10, 13, 14, 15)
- **Corrected: 7** (1, 2, 3, 6, 8, 9, 12)
- **Could not verify: 2** (4, 11)

Corrections in one line each:

1. Google: the quota page doesn't define "external AI agent". "Must use MCP or gwscli" is listed under the Scaled Tier. The Addendum's MCP rule already applies to any tool that "is or is driven by an AI Agent", with no 2027 start date.
2. X: the docs never say "no free tier". They say "no subscriptions". The guidelines still mention a "free tier". "No free tier for new signups" is a community claim.
3. X: the Basic retirement is confirmed by an official @XDevelopers post. The Pro retirement rests on a forum post I could not open, and X's own changelog of Nov 30, 2026 still names "Pro" as a self-serve tier.
6. CASA: the TAC page loads again. $675 and $855 are confirmed. AL2 is $4,500 per application per year. $3,600 is an AL1 tier and $5,400 is an AL2 bundle with SOC 2 and HIPAA. So the "AL2 $3.6k to $5.4k" range is wrong.
8. Zoom: the domain check covers the OAuth redirect URL, but only at Marketplace app submission. "Must ask on the devforum" is no longer the only route: Composio now documents a callback forwarder on your own domain (not tested with Zoom).
9. Shopify: Composio does publish its egress IPs (four /32 addresses). Our "NOT FOUND" is wrong.
12. LinkedIn: "only product" applies when you request the Development tier. After Standard tier approval, LinkedIn's FAQ says to add Community Management to an existing Advertising API app.

What the master must decide is listed at the end.

---

## 1. Google: external AI agents must use MCP; Workspace AI Tools Addendum

**Claim as written:** From 2027-02-01, "external AI agents" calling Google Workspace REST APIs directly are held to Standard Tier quotas and "must use MCP or gwscli". The Workspace AI Tools Addendum (2026-11-24) says agent tools "must use a Google MCP" and bars keeping "Google Technical Information" over 30 days. (providers-hard.md:137, :138)

**Verdict: Corrected.** The quotes are accurate, but they need context.

Settling quotes:

- Quota page, under the heading "Scaled Tier ... Under this tier:": "External AI agents or similar access tools must use MCP or gwscli to obtain data from Google Workspace APIs. Starting February 1, 2027, external AI agents calling Google Workspace REST APIs directly are limited to Standard Tier quotas regardless of tier. Internal agentic use cases aren't required to use MCP and can choose to use REST APIs, MCP servers, or gwscli." (https://developers.google.com/workspace/guides/quota-pricing, page "Last updated 2026-12-01 UTC", opened 2026-12-06)
- The quota page does not define "external AI agent". Searched the whole page.
- Addendum, "Last modified: November 24, 2026": "“ GWS Access Tool ” means any AI Agent, AI Harness, software, application, AI model, service employing an AI model, or other tool that can be used to obtain or access user data via a GWS Access Point." (https://workspace.google.com/terms/ai-tools/, opened 2026-12-06)
- Addendum: "“ AI Agents ” are goal-oriented artificial intelligence (AI) systems or workflows that perform actions or tasks on your behalf in a supervised or autonomous manner." (same URL)
- Addendum: "“ Third-Party Access Tool ” means any GWS Access Tool that is (a) provided or operated by a third party or (b) deployed or executed via a third-party AI Harness." (same URL)
- Addendum: "The GWS Access Tool must use a Google MCP where the GWS Access Tool is or is driven by an AI Agent, an AI Harness or an AI model or service employing an AI model." (same URL)
- Addendum: "“ Google MCP ” means a model context protocol server, endpoint, or tool interface (such as Google Workspace CLI), if made available by Google..." (same URL)
- Addendum: "Store any Google Technical Information for more than 30 days" is listed as prohibited. Its definition: information "obtained or derived from access to or interaction with the GWS Access Point(s) (including vector embeddings, memory indexes, user profiles, organizational graphs, and findings)... Google Technical Information does not include any user data." (same URL)
- Addendum: "In the event of a conflict between this Addendum and the remainder of the API Terms, this Addendum governs." (same URL)

**Corrected wording:** "Google's quota page says external AI agents must use MCP or gwscli, and from February 1, 2027 agents calling the REST APIs directly get only Standard Tier quotas. The page doesn't define 'external'. Internal agentic use is exempt. Separately, the Workspace AI Tools Addendum (Nov 24, 2026) already requires any tool that 'is or is driven by an AI Agent' to use a Google MCP (which includes the Workspace CLI). It has no future start date. A Composio-backed agent fits its definition of a 'Third-Party Access Tool'. Whether Google will enforce it against REST-based toolkits is not stated."

**Evidence level:** Docs say (for the quotes). "Composio's Gmail toolkit is covered" stays inferred: the Addendum's definitions plainly fit it, but no Google or Composio page says so.

## 2. X: no free tier for new signups

**Claim as written:** X has no free tier for new signups; the API is pay-per-use from prepaid credits. (providers-hard.md:914)

**Verdict: Corrected.** Pay-per-use from prepaid credits is confirmed. "No free tier" is not stated by X.

Settling quotes:

- "The X API uses pay-per-usage pricing. No subscriptions—pay only for what you use." and "Purchase credits upfront in the Developer Console." (https://docs.x.com/x-api/getting-started/pricing, opened 2026-12-06)
- The pricing page lists no free allowance. The only free credits need a first card and a first purchase: "Earn $20 in free X API credits when you save your first eligible payment card and complete your first credit purchase". (same URL)
- The getting-access page (https://docs.x.com/x-api/getting-started/getting-access, opened 2026-12-06) lists three sign-up steps (console, Developer Agreement, profile). It says nothing about a free tier.
- Contradiction, X's own guidelines: "Commercial use | Requires appropriate paid tier; free tier is non-commercial only". (https://docs.x.com/developer-guidelines, opened 2026-12-06)
- The changelog calls the old plan "Legacy Free tier": "Recently active Legacy Free tier users receive a one-time $10 voucher." (https://docs.x.com/changelog, Feb 6, 2026 entry, opened 2026-12-06)
- Community: "New accounts, though, start on pay-per-use: there is no subscription to buy and no standing free allowance." (https://www.twitterapis.com/blogs/x-api-pricing-change-2026, opened 2026-12-06)

I could not check console.x.com: that needs an X login.

**Corrected wording:** "X's docs say the API is pay-per-use with no subscriptions, and credits are bought up front. The pricing page lists no free allowance; the only free credits come after your first card and first purchase. X calls the old plan the 'Legacy Free tier'. X's developer guidelines still mention a 'free tier', which looks stale."

**Evidence level:** Docs say (pay-per-use, no subscriptions, credits up front). Community reports (no free tier for new signups).

## 3. X: legacy Basic and Pro retired

**Claim as written:** X retired legacy Basic ($200/mo) and Pro ($5,000/mo) after 2026-06-01 and 2026-09-01. (providers-hard.md:929)

**Verdict: Corrected.** Basic is confirmed by X's official account. Pro is still unverified and partly contradicted.

Settling quotes:

- Basic, @XDevelopers post, May 21, 2026: "Legacy Basic plans (monthly & annual) are being deprecated. All Basic subscribers will be automatically migrated to the new Pay-Per-Use plan after June 1, 2026." (https://x.com/XDevelopers/status/2057572111020134462, read through publish.twitter.com oEmbed, 2026-12-06)
- Pro: the only source is a forum post, https://devcommunity.x.com/t/important-update-legacy-x-api-pro-plans-are-moving-to-pay-per-use-ppu/273255. The forum returned 403 ("Crawler is not allowed") to my plain request, so I could not read it. The vendor blog says: "On August 14, 2026, X announced that legacy Pro plans, monthly and annual, were being deprecated and that every Pro subscriber would be moved to pay-per-use automatically at the end of their billing cycle after September 1, with a default spend cap of $10,000 per billing cycle". (https://www.twitterapis.com/blogs/x-api-pricing-change-2026, opened 2026-12-06)
- Contradiction, X changelog, Nov 30, 2026 entry: "Both trends.new and news.new are available on self-serve (Pay-Per-Use at $0.005 per delivered event, and Pro), Enterprise, and Partner tiers." (https://docs.x.com/changelog, opened 2026-12-06) This names Pro as a live self-serve tier three months after the claimed retirement.
- The docs changelog has no entry for either retirement. The Feb 6, 2026 entry still says "Basic and Pro plans remain available".

**Corrected wording:** "X deprecated legacy Basic and moved Basic subscribers to pay-per-use after June 1, 2026 (official @XDevelopers post). One vendor blog reports the same for Pro after September 1, 2026, but X's own changelog still listed Pro as a self-serve tier on November 30, 2026. Either way, a new developer can't buy Basic or Pro."

Note: "a new developer can't buy Basic or Pro" is inferred from the pricing page ("No subscriptions").

**Evidence level:** Basic: Docs say (official X account post). Pro: Community reports (1 report), with an official source pointing the other way.

## 4. Slack: lower history limits do not apply to existing unlisted installs

**Claim as written:** Slack's lower history-read limits (1 request/min, 15 objects) do not apply to existing installs of unlisted apps. (providers-review.md:212-215, :115)

**Verdict: Could not verify.** Slack's own sources still disagree.

Settling quotes:

- Live changelog page: "The new rate limits will not be applied to existing installations of unlisted, distributed applications published outside the Marketplace." It also says "Existing installations of apps distributed outside the Marketplace (excluding internal customer-built apps) will not be impacted." (https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps, opened 2026-12-06)
- Slack RSS feed, same item: "The new rate limits will be applied to existing installations of unlisted, distributed applications published outside the Marketplace on March 3, 2026." (https://api.slack.com/changelog.rss, opened 2026-12-06)
- Follow-up post, June 3, 2025: "Any internal customer-built apps will maintain their existing rate limits and will not be subject to the new posted limits." (https://docs.slack.dev/changelog/2025/06/03/rate-limits-clarity, opened 2026-12-06) It doesn't settle the existing-install question.
- I did not re-open the OneUptime PR or the Conferbot blog; both are community sources.

**Wording for the guide:** "Slack's live changelog says the lower limits don't apply to existing installs of unlisted apps; Slack's RSS feed for the same item says they apply from March 3, 2026. Test it on a real install." For a new Composio user this barely matters: every install they make is a new install, and new installs get the low limit under both versions.

**Evidence level:** Unverified (official sources conflict). Show both quotes in a gotcha.

## 5. Slack: terms reserve commercial distribution for the Marketplace

**Claim as written:** Slack's terms reserve commercial distribution for the Marketplace, so an unlisted public app used commercially breaks the terms. (providers-review.md:18, :47)

**Verdict: Confirmed**, with two exceptions the guide should name.

Settling quotes (all from https://slack.com/terms/api, "Effective: 10th October 2025", opened 2026-12-06):

- "You may not Commercially Distribute an Application that integrates with the Slack APIs unless you are authorised to do so under a separate agreement with Slack or our parent company, Salesforce."
- "By ‘ Commercially Distribute ’, we mean any situation where your Application integrates with Slack APIs and users could pay fees for your product, service or features – whether it’s a direct charge to access the App, a ‘freemium’ model where some features are gated, or a free App that connects to a paid product or service."
- "For most Applications, obtaining a separate agreement that authorises Commercial Distribution simply means submitting to our Marketplace and agreeing to the Marketplace Agreement . Alternatively, you may enter into a partner agreement with Slack or Salesforce that authorises you to Commercially Distribute."
- "These restrictions do not apply if your Application and any products or services connected to it were created for use only by a single third party."
- Changelog FAQ: "the Slack Marketplace is the only appropriate channel for commercially distributing apps built with Slack APIs, whether those apps are "unlisted" (published outside of the Marketplace) or provi..." (https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps, opened 2026-12-06)

**Wording for the guide:** keep the claim, and add the two exits: a partner agreement with Slack or Salesforce, and an app built for a single third party. Note that the definition is broad: a free app that connects to a paid product counts.

**Evidence level:** Docs say.

## 6. CASA lab prices

**Claim as written:** TAC "ADA CASA Basic $675" and Premium $855 (AL1), AL2 about $3.6k-$5.4k. (providers-hard.md:57)

**Verdict: Corrected.** The page loaded with plain curl today, with no Cloudflare challenge. AL1 prices are confirmed; the AL2 range is wrong.

Settling quotes (https://casa.tacsecurity.com/, opened 2026-12-06):

- "ADA CASA - Basic $675 $1800 Per application ... Cloud Application Security Assessment for AL1 (One Time) 2 Cycle Revalidation ... Assessment to LoV in 1-3 Weeks" ($1800 is the struck-through list price)
- "ADA CASA - Premium ... $855 $2700 Per application ... Cloud Application Security Assessment for AL1 (One Time) Unlimited Revalidation"
- "ADA CASA - Enterprise AL2 ... $4500 $18000 Per application (annual) ... Cloud Application Security Assessment for AL2 (One Time)"
- "ADA CASA-Enterprise AL1 Addon SOC2 $3600" is an **AL1** tier, not AL2.
- "ADA CASA - Enterprise AL2 + SOC 2 Type I + HIPPA ... $5400 ... Per application (annual)" is a bundle that includes SOC 2 and HIPAA.

**Corrected wording:** "TAC Security's price list (2026-12-06): AL1 Basic $675 and Premium $855 per application; AL2 Enterprise $4,500 per application per year. Other labs charge different prices. You pay the lab, not Google."

**Evidence level:** Community reports. This is the lab's own price page, not Google, so never "Docs say". Google's own line, "Google does not charge the developer any fees for security assessment", stays Docs say (not re-opened by me; already confirmed at providers-hard.md:56).

## 7. Google: 100-user cap for the project's whole life; Personal mode

**Claim as written:** Google's 100-new-user cap for unverified production apps covers the project's whole life and "cannot be reset". The new Personal mode skips verification, the user cap and the 7-day token expiry. (providers-hard.md:66, :64)

**Verdict: Confirmed.**

Settling quotes:

- "The user cap applies over the entire lifetime of the project, and it cannot be reset or changed." (https://support.google.com/cloud/answer/15549945, opened 2026-12-06; same sentence at https://support.google.com/cloud/answer/13463817)
- "Apps that present the unverified app screen to users | 100 new users in total, after the app presents the unverified app screen". The table also says the quotas "might be adjusted for specific apps based on the app history, developer reputation, and riskiness." (https://support.google.com/cloud/answer/7454865, opened 2026-12-06)
- "Personal mode apps do not require OAuth app verification , are not subject to the OAuth user cap or 7-day test user token expiration, and do no[t display the unverified app screen]." (https://support.google.com/cloud/answer/15549945, opened 2026-12-06)
- "Personal mode is a one-time selection when configuring a new application: once a project is configured with a user type of Personal , it cannot be changed to External or Internal". (same URL)

**Wording for the guide:** keep the claim. Add that the cap counts only users granting unapproved sensitive or restricted scopes, and that Personal mode works only for the Google account that created the app.

**Evidence level:** Docs say.

## 8. Zoom: redirect domain must be verified as yours

**Claim as written:** Zoom requires the OAuth redirect domain to be verified as yours, so a Composio user cannot pass with backend.composio.dev and must ask on the devforum. (providers-review.md:591)

**Verdict: Corrected.** The rule is confirmed, and it does cover redirect URLs. But it applies at app submission, and the devforum is no longer the only route.

Settling quotes:

- "We perform a one-time verification to make sure that the domains where you receive Zoom callbacks are owned by you. The domain validation for app submissions is account-based." (https://developers.zoom.us/docs/distribute/app-submission/verify-domains/, opened 2026-12-06)
- The fields it checks include "Redirect URL for OAuth". The page says: "The build flow reads these URL fields... Privacy Policy URL Terms of Use URL Redirect URL for OAuth Zoom Chat Subscription Bot URL Webhook Callback URL Home URL And displays the unique domains under Verify Domains ." (same URL)
- "Request manual approval from Zoom support . This is a good option to choose if you do not have permission to update your domain host, web server, or homepage". The page also says "A member of the Zoom Support team will be happy to assist you within 48 hours." (same URL)
- New: Composio now documents its own-domain route: "If the toolkit and provider support a custom redirect URI, you can register an HTTPS endpoint you control, such as `https://your-app.com/oauth/provider-callback`, in both the provider's OAuth app and the auth config's `oauth_redirect_uri`... that endpoint must return a browser redirect to the fixed Composio callback, preserving the original query string". (https://docs.composio.dev/docs/authentication/white-labeling-authentication.md, opened 2026-12-06)
- The Composio devforum thread exists, with 1 post and no reply. It is dated 2026-11-30 and says "Our OAuth redirect URL is https://backend.composio.dev/api/v1/auth-apps/add . Composio is our OAuth integration provider and owns composio.dev, so we can’t add a TXT reco[rd]". (https://devforum.zoom.us/t/148444.json, opened 2026-12-06)

**Corrected wording:** "To publish on the Zoom Marketplace, every domain in your app's URLs must be verified as yours, including the OAuth redirect URL. backend.composio.dev can't pass the self-service check. You have two routes. One: ask Zoom for manual approval on the devforum (Zoom says within 48 hours; outcomes for third-party callback domains aren't public). Two: put a redirect endpoint on your own domain that forwards to Composio's callback, which Composio's docs describe. Neither route has been tested with Zoom."

**Evidence level:** Docs say (Zoom's rule and the manual route; Composio's forwarder). Unverified: whether either route passes for Zoom. Community reports: the devforum threads.

## 9. Shopify: public apps without an IP allowlist delisted; Composio egress IPs not published

**Claim as written:** Since 2026-11-20 Shopify delists public apps without an IP allowlist, and Composio's egress IPs are not published. (providers-selfserve-byo.md:473, :644)

**Verdict: Corrected.** The Shopify half is confirmed. The Composio half is wrong.

Settling quotes:

- "IP allowlists are required for all public apps: * **November 12, 2026**: Shopify blocks bulk queries and bulk mutations from public apps that don't have an IP allowlist. * **November 20, 2026**: Public apps without an IP allowlist are delisted from the Shopify App Store and blocked from new installs. They're also flagged to merchants in **Settings** > **Apps**. Existing installs keep working. * **January 15, 2027**: Merchants using the app see a warning in the Shopify admin." (https://shopify.dev/docs/apps/build/dev-dashboard/ip-allowlist.md, opened 2026-12-06)
- Composio: "In Composio Cloud, requests to connected services, including OAuth authorization, token refreshes, and tool calls, come from these addresses: * `52.72.72.59/32` * `54.243.138.89/32` * `54.224.131.195/32` * `34.233.50.61/32` Add all four." (https://docs.composio.dev/docs/security/outbound-ips.md, opened 2026-12-06)
- The same four IPs, with the allowlist steps, are on https://composio.dev/auth/shopify (opened 2026-12-06).
- The Shopify toolkit page (https://docs.composio.dev/toolkits/shopify.md) does not list them. That page is probably where the NOT FOUND came from.

**Corrected wording:** "Since November 20, 2026, Shopify delists public apps without an IP allowlist and blocks new installs. Composio publishes its four Cloud outbound IPs. Add all four to your app's allowlist. BYOC or self-hosted Composio uses its own addresses."

**Evidence level:** Docs say.

## 10. Meta: new apps can't set up Instagram Login

**Claim as written:** Newly created Meta apps cannot set up "Instagram API with Instagram Login"; they get Unified Login, which needs a business portfolio. (providers-hard.md:466)

**Verdict: Confirmed.** The migration guide gives no date.

Settling quotes:

- "**New apps.** Newly created apps can't set up the Instagram API with Instagram Login." (https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md, opened 2026-12-06)
- "Your existing integrations will continue to work. There is no end date yet." (same URL)
- "A business portfolio that owns the app. The **API setup with Unified login** tab only appears for apps owned by a business portfolio". (same URL)
- Unified Login overview table: "**Business portfolio** | Required". (https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login.md, opened 2026-12-06)
- For end users, it softens: "A business portfolio. Every Instagram professional account already has one." (migration guide, same URL as above)
- The Instagram Platform changelog (https://developers.facebook.com/documentation/instagram-platform/changelog.md) has no entry for the change. The "late Oct 2026" date comes only from GitHub issues (community).

**Wording for the guide:** keep it. Say the app must be owned by a business portfolio, and that every Instagram professional account already has one on the user side. Show the date as "reported from late October 2026".

**Evidence level:** Docs say (the rule). Community reports (the start date).

## 11. Meta: dashboard says "Most submissions are reviewed within 20 days"

**Claim as written:** Meta's App Review dashboard now says "Most submissions are reviewed within 20 days", against the docs' "less than one week". (providers-hard.md:354)

**Verdict: Could not verify.** The dashboard needs a Meta app and a login. The three community reports also disagree with each other.

Settling quotes:

- Official: "It typically takes us less than one week to process your submission", and review "often takes only 2–3 days, but may take longer during peak periods." (https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction, opened 2026-12-06 via WebFetch; plain curl got HTTP 400)
- Official: "your submission will be queued and you should receive a decision within a week." (https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md, opened 2026-12-06)
- Community 1: "Meta App Official Dashboard updated 2nd June 2026 ... Meta's dashboard now says: "Most submissions are reviewed within 20 days." It used to say 10." (https://www.saurabhdhar.com/blog/meta-app-review-20-days-2026-what-changed, June 9 2026, opened 2026-12-06; the author sells review services)
- Community 2: "When we checked on November 4, 2026, Meta's estimate had moved from 10 business days to 20." (https://www.tryadeli.com/blog/meta-app-review-time, updated Dec 1 2026, opened 2026-12-06; vendor)
- Community 3: "Meta is now explicitly telling developers to expect a 20-day wait for most submissions." (https://bundle.social/blog/meta-app-review-20-days, Aug 4 2026, opened 2026-12-06; vendor)

The three disagree on when the change happened (June, by August, November) and on the wording (days or business days). Only one gives the exact sentence.

**Wording for the guide:** "Meta's docs say a decision usually comes within a week. Three vendor blogs (2026) report that Meta's dashboard now estimates up to 20 days per round; they disagree on the date and wording."

**Evidence level:** Docs say ("within a week"), shown next to Community reports (3 reports, all vendors, inconsistent) for 20 days.

## 12. LinkedIn: Community Management must be the only product; rejected app cannot re-apply

**Claim as written:** LinkedIn Community Management must be the only product on its app, and a rejected app cannot re-apply ("create a new app"). (providers-hard.md:707, :755)

**Verdict: Corrected.** The re-apply rule is confirmed. "Only product" holds only for the Development tier request.

Settling quotes:

- "The Community Management API requires that it be the only product associated with a developer application due to legal and security constraints. If your current application already has other provisioned products (for example, Ads API, Share) or pending product requests, the option to request the Community Management API is disabled (grayed out)." (https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide, "Last updated on 2026-05-18", opened 2026-12-06)
- But: "Only request Community Management API Development Tier access with new developer applications that don't have access to other API products." Then: "5. Can the Community Management API product be added to an existing app? Yes, follow the steps in FAQ #1." (https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview, "Last updated on 2026-05-15", opened 2026-12-06)
- FAQ #1: "Create a new developer application with the same company page as your Advertising API. Apply for Community Management API Development Tier access . Upon approval, complete the Standard Tier access request form... Once approved, request Community Management API Standard Tier access on your existing Advertising API developer application." And FAQ #2: "The newly created developer application was used for verification purposes only and can be discarded." (same URL)
- Rejection: "If your application is rejected, review the qualifications, create a new app, and submit a new Development tier access request form. You won't be able to re-apply for Development tier access with your existing app." The same applies to the Standard tier. (https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review, opened 2026-12-06)
- Exception: missing information gets "a Reapply option", and "the request is marked as Insufficient Details , and the Reapply flow is enabled, allowing you to submit a new request without creating a new application." (partner support guide, same URL as above)

**Corrected wording:** "Request Community Management's Development tier from a new app with no other products or pending requests. LinkedIn's FAQ says that once Standard tier is approved, you can request it on an existing Advertising API app and discard the verification app. If Community Management is rejected, that app can't re-apply; create a new one. The exception is an 'Insufficient Details' outcome, which gets a Reapply button."

Open: the FAQ only mentions Advertising API apps. It doesn't say whether Standard tier can be added to an app that has "Sign In with LinkedIn using OpenID Connect". So the "use two client IDs" advice is still the safe default, but it is not proven necessary.

**Evidence level:** Docs say.

## 13. HubSpot: legacy public apps can't be created; AI apps need per-user permissions

**Claim as written:** Legacy public apps cannot be created since 2026-06-23, and AI apps that pick CRM actions must enforce per-user permissions ("Standard OAuth tokens are not sufficient"). (providers-review.md:307, :361)

**Verdict: Confirmed.** The AI rule is a Marketplace listing rule, as the research file already says at :360. The one-line summary in claims-to-recheck.md drops that scope; the guide must keep it.

Settling quotes:

- "As of June 23, 2026, legacy public apps can no longer be created. Existing legacy public apps will continue to be supported, but don't have access to the latest app features." (banner on https://developers.hubspot.com/docs/apps/legacy-apps/public-apps/overview, opened 2026-12-06; the banner is in the page script, not the visible body text)
- "New accounts (created on or after May 26, 2026): Legacy public app creation is disabled as of May 26, 2026. Existing accounts (created before May 26, 2026): Legacy public app creation is disabled as of June 23, 2026." (https://developers.hubspot.com/changelog/legacy-public-app-creation-sunset, opened 2026-12-06)
- The scope of the AI rule. The page is titled "HubSpot Marketplace restrictions" with the summary "Learn more about app types that cannot be listed on the HubSpot Marketplace." It says: "Non-deterministic access : apps where an AI interprets natural language and decides which CRM actions to take must enforce user-level permissions... Standard OAuth tokens are not sufficient for this purpose." (https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/marketplace-restrictions, "Last modified on December 1, 2026", opened 2026-12-06)
- Listing requirements: "AI connectors : if your app is an AI connector - an app that primarily connects HubSpot to external generative AI tools - it must require user-level permissions by setting access to user-level or be built with HubSpot’s MCP Server ." (https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/app-marketplace-listing-requirements, opened 2026-12-06)

**Wording for the guide:** "To list on the HubSpot Marketplace, an app where AI picks the CRM actions must enforce user-level permissions." Don't present it as a rule for unlisted apps.

**Evidence level:** Docs say.

## 14. Linear: admin approval for third-party apps since 2026-09-03

**Claim as written:** Linear workspaces on paid plans can require admin approval for third-party apps, since 2026-09-03. (providers-selfserve-byo.md:324)

**Verdict: Confirmed**, date included.

Settling quotes:

- "Enable third-party application approvals for your workspace to maintain control over which applications can be installed. Available to workspaces on any paid plan." Also: "A workspace owner in an Enterprise workspace—or a workspace admin in any other paid workspace—can turn on third-party application approvals from Settings > Administration > Security ." (https://linear.app/docs/third-party-application-approvals, opened 2026-12-06)
- Changelog dated "September 3, 2026": "Third-party app approvals are now available on paid Linear plans, allowing admins to review and approve apps before they’re installed." (https://linear.app/changelog/2026-09-03-priority-inbox, opened 2026-12-06)

**Wording for the guide:** keep it. Add that it is off until an admin turns it on.

**Evidence level:** Docs say.

## 15. Composio redirect URI: v3 documented, toolkit pages show v1, both work

**Claim as written:** The redirect URI to register is `https://backend.composio.dev/api/v3/toolkits/auth/callback`; the toolkit pages still show the v1 `/api/v1/auth-apps/add`, and both work. (composio-auth.md:102-103)

**Verdict: Confirmed** as documentation. "Both work" is what Composio's docs say; it is not yet tested by us.

Settling quotes:

- "Register `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the provider's authorized redirect URI. Set this same URL explicitly as `oauth_redirect_uri` in Composio. Some toolkit defaults use the supported legacy callback `/api/v1/auth-apps/add`; don't rely on a default that differs from your provider registration." (https://docs.composio.dev/docs/authentication/white-labeling-authentication.md, opened 2026-12-06)
- Gmail toolkit: "add this URI under **Authorized redirect URIs**: `https://backend.composio.dev/api/v1/auth-apps/add` It must exactly match the `oauth_redirect_uri` field of your Composio auth config." (https://docs.composio.dev/toolkits/gmail.md, opened 2026-12-06)
- Slack toolkit: "enter `https://backend.composio.dev/api/v1/auth-apps/add`... It must exactly match the auth config's `oauth_redirect_uri` field." (https://docs.composio.dev/toolkits/slack.md, opened 2026-12-06)
- The Shopify and Zoom toolkit pages also show v1 (https://docs.composio.dev/toolkits/shopify.md, https://docs.composio.dev/toolkits/zoom.md, opened 2026-12-06). composio.dev/auth/hubspot shows v3.

**Wording for the guide:** "Register the redirect URI your Composio auth config shows, and make sure it matches `oauth_redirect_uri` exactly. Composio's docs name `/api/v3/toolkits/auth/callback` and call `/api/v1/auth-apps/add` a supported legacy callback." Upgrade to "Tested by us" once T13 records what the form shows.

**Evidence level:** Docs say (upgrade to Tested by us after T13).

---

## New risky claims noticed on the way

1. **composio-auth.md:104 and providers-review.md:592 are now partly wrong.** "Custom domain: none" and "custom-domain workaround ... NOT FOUND" no longer hold for the provider callback. Composio's white-labeling page now has a section "Optional: register your own provider callback endpoint" (quoted in claim 8). composio.dev/auth/gmail says: "Submitting this app for Google verification? Use a callback URL on your own domain instead. Google makes you verify every domain on your OAuth client in Search Console, and you can’t verify composio.dev." (https://composio.dev/auth/gmail, opened 2026-12-06). The Connect Link host still can't change. This affects the Gmail (Google domain verification) and Zoom guides, and probably others that verify domains.
2. **The Google Addendum's MCP rule may already be in force.** Claim 1 was filed as an upcoming 2027 item, but the Addendum (Nov 24, 2026) has no future start date. It says an agent-driven tool "must use a Google MCP". If that reading holds, a Composio Gmail toolkit making REST calls for an agent is already out of line with the terms, not just facing a quota cut in 2027. This is the highest-impact item in this pass.
3. **X Pro may still exist.** X's own changelog (Nov 30, 2026) lists "Pro" as a self-serve tier (claim 3). Any guide line that says "X has only pay-per-use and Enterprise" should say "for new developers".
4. **Meta's "20 days" start date is inconsistent.** The vendor blogs put it in June, by August, or in November 2026. Don't give a date.
5. Low confidence, just a watch item: the X docs pages carry a feature flag named "starter-pricing". That may mean a new plan is coming. Nothing visible on the pages yet.

## What the master must decide

1. Gmail guide: move the Addendum's "must use a Google MCP" rule from "upcoming 2027" to "in force now (terms)". Also decide whether to say plainly that Composio's REST-based Gmail toolkit may not meet it.
2. Zoom guide and Composio auth notes: replace "must ask on the devforum" with the two routes, and fix the "no custom domain" line in composio-auth.md:104.
3. CASA cost: show as Community reports with AL2 at $4,500 per year (TAC), or as a range across labs.
4. Slack claim 4: keep it as an Unverified gotcha that says "test it".
