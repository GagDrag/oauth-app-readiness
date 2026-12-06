# Provider deep dives: Google (Gmail, Drive), Meta (Facebook Login, Instagram), LinkedIn, X

## Summary
- Gmail and Drive: Composio's default scopes (`https://mail.google.com/`, `drive`) are restricted. Production then needs restricted-scope verification plus a yearly paid CASA assessment. Google says about 6 weeks; 2024-2026 reports say 2 to 4 months. `gmail.send` (sensitive, about 10 business days) or `drive.file` (brand check only, minutes to 3 business days) avoid CASA.
- Google before approval: Testing mode allows 100 test users, and their tokens expire after 7 days. An unverified production app shows a warning screen and has a 100-new-user cap for the project's whole life, with no reset. Internal (Workspace) apps and the new Personal mode skip verification.
- Google, new risk: from 2027-02-01, "external AI agents" calling Workspace REST APIs directly are held to Standard Tier quotas and "must use MCP or gwscli". This may hit Composio's Gmail and Drive toolkits whoever owns the OAuth app.
- Meta: `public_profile` and `email` need no App Review, but Advanced Access needs Business Verification. Every other permission is reviewed one by one, with a screencast. Docs say "less than one week, often 2-3 days" per round. 2026 reports say the dashboard shows "within 20 days", with rounds of 8-22 days and 1-3 months when there are rejections.
- Instagram: since late Oct 2026, new Meta apps cannot use "Instagram API with Instagram Login". They get "Unified Login", which needs a business portfolio. Only professional accounts work.
- LinkedIn: Sign In with OpenID Connect and Share on LinkedIn are self-serve, with no review and no cap found. Community Management, Ads and Lead Sync need a legal entity, a business email and Page-admin verification. LinkedIn publishes no timeline for these; reports range from weeks to "no answer after 3+ months". A rejection burns the app.
- X: no app review and no free tier for new signups. Pricing is pay-per-use from prepaid credits (post read $0.005, post create $0.015). OAuth 1.0a is disabled for new apps, so new apps use OAuth 2.0 with PKCE.
- Automation: none of the four providers has a public API to create an OAuth app (Google's IAP-only API shut down on 2026-03-19). An agent can only fill in the consoles through a signed-in browser. A human is needed for login and 2FA, terms, a domain and website, the demo video, business documents and payment.

## How this was made
- Four research sub-agents (one per provider) read official docs first, then community reports. I (the worker) read their drafts and re-fetched the central claims myself (see the re-check list at the end). I fixed or downgraded what failed.
- Evidence tags: `[level | url | checked date]`. Levels: docs, community, inferred, tested (unauthenticated calls only). No account was created and no login was used.
- Reddit, Stack Overflow, devcommunity.x.com and some Meta Help Center pages blocked the fetch tools. Community evidence is therefore thinner than it would be with a browser, and is mostly GitHub issues, Google forums, HN and vendor blogs. Vendor blogs have a commercial motive, and each one is marked as such.


---

# Google

Research date: 2026-12-06. Read-only web research. No account was created or used.
Tag format: [level | url | checked date]. "community" tags give the year of the report.

Page dates seen (Google developer pages show "Last updated"; support.google.com pages show none):
- restricted-scope-verification, sensitive-scope-verification, brand-verification: "Last updated 2026-11-18 UTC".
- identity/protocols/oauth2: "Last updated 2026-11-19 UTC".
- Gmail scopes page: "Last updated 2026-09-10 UTC". Drive scopes page: "Last updated 2026-09-03 UTC".
- Workspace quota-pricing and Gmail quota pages: "Last updated 2026-12-01 UTC".
- API Services User Data Policy: "Last updated February 15, 2024". Workspace AI Tools Addendum: "Last modified: November 24, 2026".
- Composio pages: front matter "last_updated: null".

Shared note: Gmail and Drive run on the same Google platform. One Google Cloud project, one brand, one verification can cover both. Most rules below are identical. What differs is the scope class, and that drives everything else.

---

## Gmail

### 1. Verdict
- Difficulty: `heavy review` for almost any useful Gmail app. Reading, drafting or modifying mail needs restricted scopes, which need restricted-scope verification plus a paid third-party security assessment (CASA) every year if data passes through your servers. Only `gmail.send` (sensitive) or `gmail.labels` (non-sensitive) avoid this. [docs | https://developers.google.com/workspace/gmail/api/auth/scopes | checked 2026-12-06]
  - Composio's default Gmail auth config requests `https://mail.google.com/`, which is restricted. So "Composio default scopes on your own app" = heavy review. [docs | https://docs.composio.dev/toolkits/gmail.md | checked 2026-12-06]
- Clock 1, first test connection on your own account: about 15 to 60 minutes. No Google wait. Personal mode or Testing mode need no review. [inferred | from the setup steps in https://support.google.com/cloud/answer/15544987 and https://docs.composio.dev/toolkits/gmail.md; no official time figure exists | checked 2026-12-06]
- Clock 2, production (any Google user can connect):
  - Official, restricted scopes: brand verification "2-3 Business days", restricted scope verification "6 weeks", with "* Please note that these estimates are not guaranteed and will vary based on developer responsiveness". [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
  - Developer page says restricted verification "can potentially take several weeks to complete". [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification | checked 2026-12-06]
  - Google's Unverified apps page says "verification might require several months" depending on data sensitivity. [docs | https://support.google.com/cloud/answer/7454865 | checked 2026-12-06]
  - Official, sensitive only (`gmail.send`): "can take up to 10 days" (developer page) or "10 Business days" (FAQ). [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
  - Community, restricted Gmail: 2026 report (Haruk AI, via Startup Fortune): correspondence March to May 2026, about 10 rejections or questions, CASA stage about 3 weeks. Same article: OpsaFlow (Gmail, year not stated) about 2 months calendar time. [community, 1 article reporting 2 cases, article dated 2026-12-06; OpsaFlow sells CASA readiness help | https://startupfortune.com/how-to-pass-google-oauth-restricted-scope-verification-before-launch-day/ | checked 2026-12-06]
  - Community, 2025: indie dev with `gmail.readonly` was told to do CASA Tier 2, "Fee: $540~", deadline January 6, 2026; author estimated 4 to 6 weeks for CASA and gave up (switched to IMAP). [community, 1 report, Oct 2025 | https://note.com/fair_badger8042/n/n87d94041ea6e?hl=en | checked 2026-12-06]
  - Community, 2026: Gmail agent developer finished "lengthy" OAuth verification, then was asked for "ADA-CASA AL1 (formerly Tier 2)". [community, 1 report, 2026-11-26 | https://news.ycombinator.com/item?id=50660286 | checked 2026-12-06]
  - Community, 2026: app submitted July 2026, demo video rejected, resubmitted 2026-08-17, no answer 7 weeks later (scopes not stated). [community, 1 report, Oct 2026 | https://discuss.google.dev/t/oauth-app-verification-stuck-under-review-6-weeks-after-resubmission-no-trust-safety-response/401881 | checked 2026-12-06]
  - Plain answer: plan 2 to 4 months for restricted Gmail scopes. The official 6 weeks is a floor, not a promise. Sensitive-only (`gmail.send`) is about 1 to 3 weeks. [inferred | from the docs figures plus the 2025-2026 community reports above | checked 2026-12-06]
  - What makes it longer: demo-video rejections (each adds about 10 days in one report), scope narrowing requests, slow replies, CASA lab queue and remediation, opening a new support thread instead of replying on the existing one. What makes it shorter: narrowest scopes, complete first submission, staying on sensitive scopes. [community | https://startupfortune.com/how-to-pass-google-oauth-restricted-scope-verification-before-launch-day/ ; https://discuss.google.dev/t/oauth-app-verification-stuck-under-review-6-weeks-after-resubmission-no-trust-safety-response/401881 | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Cost:
  - Google fee: none. "Google does not charge the developer any fees for security assessment." [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
  - CASA lab fee (restricted scopes only, yearly): paid to the lab. TAC Security list prices today: "ADA CASA - Basic $675" per application (AL1, one time, "2 Cycle Revalidation", "Assessment to LoV in 1-3 Weeks"); Premium $855 (AL1, unlimited revalidation); "Enterprise AL2 ... $4500 Per application (annual)". [community (vendor price page, not Google). A sub-agent read it by curl on 2026-12-06; my re-fetch the same day hit a Cloudflare challenge, so NOT re-confirmed by me. Web search snippets agree on $675 and $855 for AL1. AL2 is quoted as $3,600 (Enterprise AL1, competitor comparison, Nov 2026), $4,500 and $5,400 by different sources: treat AL2 as $3.6k to $5.4k. | https://casa.tacsecurity.com/ | checked 2026-12-06]
  - Older community prices: $540 Tier 2 at TAC (2024, Google Groups; 2025 note.com quote "$540~"); $720 paid to TAC (Cyberduck, 2024). [community, 3 reports | https://groups.google.com/g/google-apps-script-community/c/XgsHT2Fr7u8 ; https://note.com/fair_badger8042/n/n87d94041ea6e?hl=en ; https://github.com/iterate-ch/cyberduck/issues/16192 | checked 2026-12-06]
  - Other labs (Leviathan, Bishop Fox, NCC, Prescient, DEKRA etc.) quoted at $800 to $1,500+ for Tier 2 and $4,500 to $8,000+ for Tier 3, "as of 2024". Low confidence: vendor comparison page, no source given. [community, 1 page | https://www.switchlabs.dev/post/casa-tier-2-tier-3-security-review-providers-pricing-and-the-cheapest-option | checked 2026-12-06]
  - Paid plan: none needed for verification. Google Workspace API "Standard Tier" is "no cost"; higher quotas need the paid Scaled Tier with a billing account. [docs | https://developers.google.com/workspace/guides/quota-pricing | checked 2026-12-06]
  - Also budget for: a domain, a public homepage and privacy policy. [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]

### 2. Who can use it before approval
- Personal mode: only the Google account that created the app. "Personal mode apps do not require OAuth app verification, are not subject to the OAuth user cap or 7-day test user token expiration, and do not display the unverified app screen." One-time choice; cannot switch to External or Internal later. [docs | https://support.google.com/cloud/answer/15549945 | checked 2026-12-06]
- External + Testing: "limited to up to 100 test users listed in the OAuth consent screen". Test users see a warning screen. "Authorizations by a test user will expire seven days from the time of consent", refresh tokens too. Exception only for name/email/profile scopes, so it applies to all Gmail scopes. [docs | https://support.google.com/cloud/answer/15549945 | checked 2026-12-06] [docs | https://developers.google.com/identity/protocols/oauth2 | checked 2026-12-06]
- External + In production, not yet verified: users see the "unverified app" screen; "100 new users in total, after the app presents the unverified app screen". The cap "applies over the entire lifetime of the project, and it cannot be reset or changed". [docs | https://support.google.com/cloud/answer/15549945 | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Limited audience (<100 users) may stay unverified; users click through the warning. [docs | https://support.google.com/cloud/answer/13464323 | checked 2026-12-06]
- The 7-day expiry is tied to "Testing" status, so an unverified "In production" app does not get it, but does get the warning and the 100-user lifetime cap. [inferred | from the wording of https://developers.google.com/identity/protocols/oauth2 and https://support.google.com/cloud/answer/15549945 | checked 2026-12-06]
- Internal (Workspace or Cloud Identity org only): no verification, no unverified screen, no 100-user cap; only org members can sign in ("org_internal" error otherwise). Org admins may need to allow restricted Gmail/Drive scopes. [docs | https://support.google.com/cloud/answer/13464323 | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/15549945 | checked 2026-12-06]
- Workspace admin trust / Marketplace admin install: admins can allow an unverified app for their domain. [docs | https://support.google.com/cloud/answer/13464323 | checked 2026-12-06]

### 3. The path
Clock 1 (test connection):
1. Sign in to Google Cloud console with a Google account (2FA likely) | you | minutes | https://console.cloud.google.com/ [inferred | console requires a signed-in Google account | checked 2026-12-06]
2. Create or pick a Google Cloud project | agent | 1 min | https://support.google.com/cloud/answer/13461325 [docs | checked 2026-12-06]
3. Enable Gmail API (`gcloud services enable` works) | agent | 1 min | https://developers.google.com/workspace/guides/workspace-cli [docs | checked 2026-12-06]
4. Google Auth Platform > Branding: app name, support email, developer contact | agent (browser) | 5 min | https://support.google.com/cloud/answer/15544987 [docs | checked 2026-12-06]
5. Audience: pick Personal, Internal or External; if External, add test users (max 100) | you decide, agent clicks | 2 min | https://support.google.com/cloud/answer/15549945 [docs | checked 2026-12-06]
6. Data Access: add the scopes | agent (browser) | 5 min | https://docs.composio.dev/toolkits/gmail.md [docs | checked 2026-12-06]
7. Clients > Create client > Web application, redirect URI `https://backend.composio.dev/api/v1/auth-apps/add` (or `https://backend.composio.dev/api/v3/toolkits/auth/callback`, set in both places). Copy the secret now; it is shown only once. | agent (browser) | 2 min | https://docs.composio.dev/toolkits/gmail.md ; https://docs.composio.dev/docs/auth-configuration/custom-auth-configs.md ; https://support.google.com/cloud/answer/15549257 [docs | checked 2026-12-06]
8. Composio dashboard: Auth Config > Gmail > OAuth 2.0 > Your Own Credentials | agent | 2 min | https://docs.composio.dev/toolkits/gmail.md [docs | checked 2026-12-06]
9. Connect account, sign in, approve consent (click through tester warning) | you | 2 min | https://docs.composio.dev/toolkits/gmail.md [docs | checked 2026-12-06]

Clock 2 (production):
10. Own a domain; publish a homepage (not only a login page) and a privacy policy on the same domain, linked from the homepage; add the Limited Use statement; ToS link | you | days | https://support.google.com/cloud/answer/13464321 ; https://support.google.com/cloud/answer/13463817 [docs | checked 2026-12-06]
11. Verify the domain in Google Search Console with a project Owner/Editor account | you (DNS access) or agent with DNS access | minutes to 1 day | https://support.google.com/cloud/answer/13464321 [docs | checked 2026-12-06]
12. Optional but likely needed: serve the OAuth redirect from your own domain (Composio supports a 302 forwarder), see Gotchas | agent/you | hours | https://docs.composio.dev/docs/authentication/white-labeling-authentication.md [docs | checked 2026-12-06]
13. Use a separate production project; Audience > Publish app (Testing to In production) | agent (browser) | 1 min | https://support.google.com/cloud/answer/13461325 [docs | checked 2026-12-06]
14. Branding > Verify Branding | agent (browser), then wait | "a few minutes"; manual review "2-3 business days" | https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification [docs | checked 2026-12-06]
15. Publish branding within 7 days of passing | agent | 1 min | https://support.google.com/cloud/answer/10311615 [docs | checked 2026-12-06]
16. Record demo video, upload to YouTube as Unlisted | you | hours | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification [docs | checked 2026-12-06]
17. Verification Center: scope justifications, video link, up to 3 doc links, submit | you write, agent can paste | 1 to 2 h | https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification [docs | checked 2026-12-06]
18. Google review with email back-and-forth to project Owners/Editors | wait + you | official 10 business days (sensitive) / 6 weeks (restricted) | https://support.google.com/cloud/answer/13463817 [docs | checked 2026-12-06]
19. Restricted only: Google Trust and Safety emails you to start CASA; pick an authorized lab, pay, run scans, fill the SAQ, fix critical/high findings, get Letter of Validation | you (payment, code fixes) + wait | lab claims 1 to 3 weeks | https://support.google.com/cloud/answer/13465431 ; https://casa.tacsecurity.com/ [docs ; vendor page | checked 2026-12-06]
20. Every 12 months: reverification plus full reassessment | you + wait | weeks | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification [docs | checked 2026-12-06]

### 4. Requirements checklist
- Legal entity / business verification: not required. No Google page checked asks for company registration or ID documents. NOT FOUND: checked https://support.google.com/cloud/answer/13464321 , https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification , https://support.google.com/cloud/answer/13461325 [checked 2026-12-06]
- Verified domain: required for External production. "You must verify that you own all domains listed in your Authorized domains section" via Search Console. [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]
- Homepage: required, public, describes the app, "can not be only a login page"; Play Store or Facebook pages do not count. [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06] [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification | checked 2026-12-06]
- Privacy policy: required, same domain as homepage, linked from homepage and consent screen, must disclose how Google user data is used. [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]
- Limited Use disclosure: required for sensitive/restricted. Example text: "{App’s} use of information received from Google APIs will adhere to Google API Services User Data Policy, including the Limited Use requirements." on a public page. [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Terms of service: depends. Branding page: home page, privacy policy and ToS links "are required for all external production apps". Older Unverified apps page: "Add URLs for your homepage and Terms of Service if you have them." Treat as required. [docs | https://support.google.com/cloud/answer/10311615 | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/7454865 | checked 2026-12-06]
- Logo: not required. If uploaded on an External production app, it triggers verification. Square 120x120, max 1 MB, JPG/PNG/BMP. [docs | https://support.google.com/cloud/answer/10311615 | checked 2026-12-06]
- Demo video: required for sensitive and restricted. YouTube Unlisted; English consent screen; shows app name on consent screen; OAuth client ID visible in the address bar; shows each scope in use; if data trains a personalized AI model, shows the user consenting. [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]
- Scope justification: required for each sensitive/restricted scope, including why a narrower scope will not work. [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]
- Reviewer test account: not in the docs checked. Community reports Google asking for test accounts or a working login. [community, 2 reports, 2026 | https://discuss.google.dev/t/oauth-app-verification-stuck-under-review-6-weeks-after-resubmission-no-trust-safety-response/401881 ; https://startupfortune.com/how-to-pass-google-oauth-restricted-scope-verification-before-launch-day/ | checked 2026-12-06]
- Security assessment (CASA): required for restricted scopes when data is accessed "from or through a third-party server", yearly. [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification | checked 2026-12-06]
- Appropriate use case: Gmail restricted scopes are only for permitted app types ("productivity" style features). [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]
- Up-to-date project contacts: required; missing notices "could result in the loss of access to Google APIs". [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]
- Published branding before data-access verification: required. [docs | https://support.google.com/cloud/answer/10311615 | checked 2026-12-06]

### 5. Scopes and what triggers review
From Google's Gmail scope table [docs | https://developers.google.com/workspace/gmail/api/auth/scopes | checked 2026-12-06], matching the Restricted Scopes list [docs | https://support.google.com/cloud/answer/13464325 | checked 2026-12-06]:
- Non-sensitive (brand verification only): `gmail.labels`, `gmail.addons.current.action.compose`, `gmail.addons.current.message.action`.
- Sensitive (sensitive-scope verification, no CASA): `gmail.send`, `gmail.addons.current.message.metadata`, `gmail.addons.current.message.readonly`.
- Restricted (restricted verification + CASA if server-side): `https://mail.google.com/` (includes IMAP/SMTP/POP), `gmail.readonly`, `gmail.compose`, `gmail.insert`, `gmail.modify`, `gmail.metadata`, `gmail.settings.basic`, `gmail.settings.sharing`.
- So yes: `gmail.compose` is restricted; `gmail.send` is sensitive.
- `mail.google.com` only if the app must permanently delete mail bypassing Trash. SMTP-only use of it "violates the minimum scope policy"; use `gmail.send` instead. [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- `gmail.settings.sharing` is for Workspace admin use through a service account with domain-wide delegation. [docs | https://developers.google.com/workspace/gmail/api/auth/scopes | checked 2026-12-06]
- Adding a new restricted scope later can require reassessment; using a scope before approval brings back the unverified screen and 100-user cap. [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- CASA tier/level (AL1 or AL2, formerly Tier 2 or Tier 3) is set by Google from data sensitivity, user count and internal signals. You do not pick it. Once AL2, always AL2. [docs | https://support.google.com/cloud/answer/13465431 | checked 2026-12-06] [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]

### 6. Gotchas
- Composio redirect domain vs authorized domains: Google says all domains used in client configuration "must be pre-registered" as authorized domains, and you "must verify that you own all domains listed" there. Composio's default redirect is on `backend.composio.dev`, which you cannot verify. Likely fix: register a redirect on your own domain that 302-forwards to Composio, which Composio documents (it notes this "does not hide Composio"). Whether Google's brand check actually fails on the Composio domain: NOT FOUND, no report checked. [inferred | from https://support.google.com/cloud/answer/10311615 , https://support.google.com/cloud/answer/13464321 , https://docs.composio.dev/docs/authentication/white-labeling-authentication.md | checked 2026-12-06]
- Redirect URI rules: exact match or `redirect_uri_mismatch`; HTTPS only (localhost exempt); no raw IPs; no wildcards; no fragments; no path traversal. [docs | https://support.google.com/cloud/answer/15549257 | checked 2026-12-06]
- Max 10 unique domains across redirect and origin URLs per project. [docs | https://support.google.com/cloud/answer/7650096 | checked 2026-12-06]
- Adding redirect URLs, JavaScript origins, or renaming the app after verification can force re-verification. [docs | https://support.google.com/cloud/answer/7454865 | checked 2026-12-06]
- Client secret is shown only at creation (since April 2025); afterwards only last 4 characters. Rotate to get a new one; max two secrets. [docs | https://support.google.com/cloud/answer/15549257 | checked 2026-12-06]
- OAuth clients inactive for 6 months are auto-deleted (email 30 days before). [docs | https://support.google.com/cloud/answer/15549257 | checked 2026-12-06]
- Refresh tokens: 7-day expiry in Testing; stop working after 6 months unused, on password change "while the token had Gmail scopes", on revocation, admin restriction, or after the 100-tokens-per-account-per-client limit (oldest silently invalidated). [docs | https://developers.google.com/identity/protocols/oauth2 | checked 2026-12-06]
- Scope mismatch between code and console shows the unverified screen even on a verified app. [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Separate projects for test and production are recommended; only production projects should be submitted. [docs | https://support.google.com/cloud/answer/13464323 | checked 2026-12-06]
- 2026 AI-agent rules (high relevance for Composio):
  - Oct 12, 2026 notice: from Nov 11, 2026, Workspace MCP servers reject clients not marked "Use this client for an AI-powered agent"; clients not marked by Nov 12, 2026 stay non-agentic, so a new client is needed. REST-only apps "are not affected". [docs | https://developers.google.com/workspace/gmail/release-notes | checked 2026-12-06]
  - Google asks for separate OAuth client IDs for human-driven features and AI agent workflows ("must create and maintain separate"). [docs | https://support.google.com/cloud/answer/15549257 | checked 2026-12-06]
  - "External AI agents or similar access tools must use MCP or gwscli to obtain data from Google Workspace APIs. Starting February 1, 2027, external AI agents calling Google Workspace REST APIs directly are limited to Standard Tier quotas regardless of tier." [docs | https://developers.google.com/workspace/guides/quota-pricing | checked 2026-12-06]
  - Workspace AI Tools Addendum (last modified Nov 24, 2026): AI-agent access tools "must use a Google MCP"; prohibits storing "Google Technical Information for more than 30 days" and using data for model training. The Addendum overrides the rest of the API Terms on conflict. What exactly "Google Technical Information" covers was not checked. [docs | https://workspace.google.com/terms/ai-tools/ | checked 2026-12-06]
  - Whether Composio's Gmail toolkit (REST calls from Composio's servers on behalf of an agent) counts as an "external AI agent" under these rules: NOT FOUND in Composio docs checked (https://docs.composio.dev/toolkits/gmail.md). Likely yes. [inferred | from the definitions on https://workspace.google.com/terms/ai-tools/ | checked 2026-12-06]
- Gmail API quota: 1,200,000 units/min/project, 6,000 units/min/user; Gmail MCP server Standard Tier capped at 5,000 requests/day/project. [docs | https://developers.google.com/workspace/gmail/api/reference/quota | checked 2026-12-06]

### 7. Blockers and what to do
- Common rejection reasons (docs): scopes broader than needed ("you will be directed to request a narrower scope"); weak justification; demo video missing the consent flow, client ID, English language or per-scope use; homepage only a login page; privacy policy not on the same domain or not matching; domain not verified; branding (name) confusable with Google products. [docs | https://support.google.com/cloud/answer/13464321 ; https://support.google.com/cloud/answer/10311615 | checked 2026-12-06]
- Common rejection reasons (community): video "not sufficiently demonstrating scope usage" (2026); Google suggests a narrower API, e.g. Picker instead of Drive scopes (2025); questions on retention/deletion wording and AI disclosure (2026); code requests scopes not in the console. [community, 3 reports | https://discuss.google.dev/t/oauth-app-verification-stuck-under-review-6-weeks-after-resubmission-no-trust-safety-response/401881 ; https://security.googlecloudcommunity.com/security-validation-5/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical-6543 ; https://startupfortune.com/how-to-pass-google-oauth-restricted-scope-verification-before-launch-day/ | checked 2026-12-06]
- Appeal path: brand check has "Request additional review" from View issues. Scope rejection: fix, select scopes again, "Submit for Verification"; "All required materials need to be resubmitted." For help, "reach out by directly responding to the last email that the verification team sent you." [docs | https://support.google.com/cloud/answer/10311615 ; https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Who to contact: only the Trust and Safety email thread. Forum users advise not opening new threads ("can reset your queue position", unverified claim). [community, 1 report, 2026 | https://discuss.google.dev/t/oauth-app-verification-stuck-under-review-6-weeks-after-resubmission-no-trust-safety-response/401881 | checked 2026-12-06]
- Response time: no SLA found. Reports of 4 to 7+ weeks without a substantive answer (Nov 2025 to Jan 2026; Aug to Oct 2026). [community, 2 reports | https://security.googlecloudcommunity.com/security-validation-5/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical-6543 ; https://discuss.google.dev/t/oauth-app-verification-stuck-under-review-6-weeks-after-resubmission-no-trust-safety-response/401881 | checked 2026-12-06]
- CASA: unfixed critical vulnerabilities can lead to API suspension; LOA needs critical/high findings fixed. [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Fallbacks if review is too heavy: stay under 100 users unverified; Internal user type for one Workspace org; Personal mode for one account; use only `gmail.send`; use Composio-managed OAuth. [docs | https://support.google.com/cloud/answer/13464323 | checked 2026-12-06] [docs | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06]

### 8. What an agent can do
- No supported API or CLI to create a general OAuth client or consent screen. The only one (IAP OAuth Admin API, `gcloud iap oauth-brands/oauth-clients`) was IAP-only and "was shut down on March 19, 2026"; "You can no longer create or manage OAuth brands or clients programmatically using this API." Google points to the console. [docs | https://docs.cloud.google.com/iap/docs/programmatic-oauth-clients | checked 2026-12-06] [docs | https://docs.cloud.google.com/iap/docs/deprecations/migrate-oauth-client | checked 2026-12-06]
- Community confirms console-only and shows browser automation as the workaround (AnswerDotAI `gclientid` drives a signed-in Chrome). [community, 2 sources | https://github.com/AnswerDotAI/gclientid ; https://daily.dev/posts/google-makes-the-machine-credential-scriptable-and-the-oauth-client-console-only-5mjokfjut | checked 2026-12-06]
- Prefilled console link exists for Personal mode: `https://console.cloud.google.com/auth/overview/personal?apis=...&clientType=desktop&isAgent=true`. Parameters are undocumented; human still clicks Continue and downloads the JSON. [community, 1 PR, merged 2026-12-06 | https://github.com/openclaw/gogcli/pull/1360 | checked 2026-12-06] [docs | https://developers.google.com/workspace/guides/workspace-cli | checked 2026-12-06]
- Scriptable: enabling APIs (`gcloud services enable`). [docs | https://developers.google.com/workspace/guides/workspace-cli | checked 2026-12-06] Project creation by gcloud: not checked this session.
- Domain verification: Composio lists a "Google Site Verification" toolkit (bring-your-own), which suggests an API exists; not checked against Google docs. DNS TXT records need DNS access. [inferred | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06]
- Walls: Google account sign-in with 2FA; terms-of-service checkboxes (must be a human decision); demo video recording and YouTube upload; written justifications that Google judges; owning a domain and website; paying the CASA lab (card); fixing code and filling the SAQ; email threads with Trust and Safety. CAPTCHA and phone verification for new Google accounts: not checked. [inferred | from the steps in https://support.google.com/cloud/answer/13461325 and https://support.google.com/cloud/answer/13465431 | checked 2026-12-06]

### 9. Composio note
- Gmail (`GMAIL`) is under "Composio-managed OAuth available (139)". [docs | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06]
- Own-app reasons per Composio: your app name on Google's consent screen, dedicated quota, scopes the managed app lacks. [docs | https://docs.composio.dev/toolkits/gmail.md | checked 2026-12-06]
- Default scopes: `https://mail.google.com/`, `userinfo.email`, `userinfo.profile`, People API read scopes. Composio says to request only what tools need. [docs | https://docs.composio.dev/toolkits/gmail.md | checked 2026-12-06]
- Redirect URI: `https://backend.composio.dev/api/v1/auth-apps/add` (toolkit page) or `https://backend.composio.dev/api/v3/toolkits/auth/callback` (general page); must match `oauth_redirect_uri` exactly. [docs | https://docs.composio.dev/toolkits/gmail.md ; https://docs.composio.dev/docs/auth-configuration/custom-auth-configs.md | checked 2026-12-06]
- Composio docs say nothing (in pages checked) about Personal mode, the agentic client flag, or the Feb 2027 MCP rule. [docs | https://docs.composio.dev/toolkits/gmail.md | checked 2026-12-06]
- The toolkit API (`/api/v3.1/toolkits/gmail`, field `composio_managed_auth_schemes`) needs an API key. [tested (curl GET returned 401 "No authentication provided") | https://backend.composio.dev/api/v3.1/toolkits/gmail | checked 2026-12-06]

### 10. Not found / contradictions
- Sensitive timeline: "up to 10 days" (developer page) vs "10 Business days" (FAQ). A search-engine snippet of an older version said "3-5 business days"; the live page no longer says that. [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification ; https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Restricted timeline: "6 weeks" (FAQ) vs "several weeks" (developer page) vs "several months" (Unverified apps page) vs community 2 to 3+ months.
- ToS: "required" (Branding page) vs "if you have them" (Unverified apps page).
- Free CASA: FAQ still mentions being "in scope for the free tier 2 assessment"; community (2024) says Google stopped accepting self-scans ("Tier 2 self scan is no longer an option"). [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06] [community, 2 reports, 2024 | https://groups.google.com/g/google-apps-script-community/c/XgsHT2Fr7u8 ; https://github.com/iterate-ch/cyberduck/issues/16192 | checked 2026-12-06]
- Naming: Google help says AL1/AL2; older pages and community say Tier 2/Tier 3. Same thing (HN 2026: "AL1 (formerly Tier 2)").
- `gmail.readonly`: Google lists it restricted; at least one vendor blog (Unipile) calls it sensitive. Google is right. [docs | https://developers.google.com/workspace/gmail/api/auth/scopes | checked 2026-12-06]
- Domain-wide installation: developer page says sensitive/restricted still need app verification; the User Data Policy says "If your app is only used by users within your own domain, then these requirements do not apply." [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification ; https://developers.google.com/terms/api-services-user-data-policy | checked 2026-12-06]
- TAC AL2 price: TAC page $4,500 (Enterprise AL2); a 2026 article says $5,400 (that is TAC's AL2+SOC2+HIPAA bundle). [community (vendor page, not re-confirmed, see Gmail §1 Cost) | https://casa.tacsecurity.com/ | checked 2026-12-06] [community | https://deepstrike.io/blog/google-casa-security-assessment-2025 | checked 2026-12-06]
- NOT FOUND: an official review SLA; a reviewer-test-account requirement in Google docs; the official list of authorized CASA labs (ADA page links "Authorized Labs" but the list did not load: checked https://www.appdefensealliance.org/standards/casa , https://appdefensealliance.dev/casa/casa-assessment (404)); whether Google rejects brand verification over a Composio redirect domain; Reddit first-hand reports (searches returned no Reddit threads).

### Schema feedback
- Difficulty depends on the scope set, not the app. Gmail with `gmail.send` is "review for public use"; with Composio defaults it is "heavy review". The schema needs a per-scope-tier verdict.
- Needs an "ongoing obligations" section: yearly reverification + CASA, 6-month client auto-deletion, policy changes (Feb 2027 agent rule).
- Needs a "platform shared with" field: Gmail and Drive share one project, brand and verification queue.
- Needs an "integration-platform conflicts" item: redirect domain owned by Composio vs Google's own-domain rule.
- Cost needs "list price today vs what people paid" and "who you pay".
- "Who can use it before approval" needs room for 4 modes (Personal, Internal, Testing, unverified production).

---

## Google Drive

### 1. Verdict
- Difficulty: depends on scope.
  - `drive.file` only: `review for public use` (brand verification only; non-sensitive). [docs | https://developers.google.com/workspace/drive/api/guides/api-specific-auth | checked 2026-12-06]
  - `drive.apps.readonly`: sensitive review. [docs | https://developers.google.com/workspace/drive/api/guides/api-specific-auth | checked 2026-12-06]
  - `drive`, `drive.readonly`, `drive.metadata(.readonly)` etc.: `heavy review` (restricted + yearly CASA when server-side). Composio's default Drive config requests `drive`, so Composio defaults = heavy review. [docs | https://docs.composio.dev/toolkits/googledrive.md | checked 2026-12-06]
- Clock 1: about 15 to 60 minutes, no Google wait (Personal mode or Testing). [inferred | from setup steps in https://support.google.com/cloud/answer/15544987 and https://docs.composio.dev/toolkits/googledrive.md | checked 2026-12-06]
- Clock 2:
  - `drive.file` only: brand verification "typically takes a few minutes" automated; manual "2-3 business days". [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification | checked 2026-12-06]
  - Restricted Drive scopes: official "6 weeks" / "several weeks" (same as Gmail). [docs | https://support.google.com/cloud/answer/13463817 ; https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification | checked 2026-12-06]
  - Community: Cyberduck (Drive + GCS), Jul 30 to Sep 11, 2024, about 6 weeks for the CASA stage alone, paid TAC $720. [community, 1 report, 2024 | https://github.com/iterate-ch/cyberduck/issues/16192 | checked 2026-12-06]
  - Community: Workspace add-on with Drive scopes submitted Nov 3, 2025, Google pushed Picker API instead of Drive scopes, still pending Jan 6, 2026 (8+ weeks). [community, 1 report, 2025-2026 | https://security.googlecloudcommunity.com/security-validation-5/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical-6543 | checked 2026-12-06]
  - Community: iA Writer balked at yearly CASA for full Drive access (2024). [community, 1 report, 2024 | https://news.ycombinator.com/item?id=41898968 | checked 2026-12-06]
  - Plain answer: `drive.file`: minutes to 3 business days after you have a domain/site. Restricted Drive: plan 2 to 4 months. [inferred | from the above | checked 2026-12-06]
- Cost: same as Gmail. No Google fee; CASA lab fee only for restricted scopes (TAC list $675 AL1 basic, $4,500 AL2 enterprise). [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06] [community (vendor page, not re-confirmed, see Gmail §1 Cost) | https://casa.tacsecurity.com/ | checked 2026-12-06]

### 2. Who can use it before approval
- Same modes and limits as Gmail: Personal (creator only, no cap, no 7-day expiry); Testing (100 test users, warning screen, 7-day expiry for all Drive scopes since they are not name/email/profile); unverified production (warning screen, 100 new users lifetime cap); Internal (org only, admin may need to allow restricted Drive scopes). [docs | https://support.google.com/cloud/answer/15549945 | checked 2026-12-06] [docs | https://developers.google.com/identity/protocols/oauth2 | checked 2026-12-06]
- With `drive.file` only (non-sensitive), the unverified-app screen and 100-user cap do not apply (they are tied to sensitive or restricted scopes); only name/logo display needs brand verification. Testing status still caps at 100 test users. [docs | https://support.google.com/cloud/answer/7454865 ; https://support.google.com/cloud/answer/10311615 | checked 2026-12-06]
- Whether the Testing 7-day expiry applies to `drive.file`: the rule exempts only name/email/profile scopes, so yes. [docs | https://developers.google.com/identity/protocols/oauth2 | checked 2026-12-06]

### 3. The path
Same steps as Gmail, with: enable Google Drive API (Composio: "the Google Drive API must be enabled in the Google Cloud project"), add Drive scopes under Data Access. [docs | https://docs.composio.dev/toolkits/googledrive.md | checked 2026-12-06]
- `drive.file` only: skip steps 16 to 19 (no demo video, no scope review, no CASA). Brand verification still needs domain, homepage, privacy policy. [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification | checked 2026-12-06]
- Restricted Drive scopes: full path incl. CASA (steps 16 to 20). [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification | checked 2026-12-06]

### 4. Requirements checklist
- Legal entity: not required (NOT FOUND, same pages as Gmail).
- Verified domain, homepage, privacy policy, ToS: required for External production (brand verification), even for `drive.file`. [docs | https://support.google.com/cloud/answer/13464321 ; https://support.google.com/cloud/answer/10311615 | checked 2026-12-06]
- Logo: optional. [docs | https://support.google.com/cloud/answer/10311615 | checked 2026-12-06]
- Demo video, scope justification, Limited Use disclosure: required for sensitive/restricted only. [docs | https://support.google.com/cloud/answer/13464321 | checked 2026-12-06]
- Security assessment: restricted scopes with server-side data only. [docs | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification | checked 2026-12-06]
- Appropriate app type for restricted Drive scopes: only "Backup and sync", "Productivity and education", "Reporting and security" apps qualify. [docs | https://developers.google.com/workspace/drive/api/guides/api-specific-auth | checked 2026-12-06]
- Reviewer test account: not in docs; community reports (see Gmail).

### 5. Scopes and what triggers review
From Google's Drive scope table [docs | https://developers.google.com/workspace/drive/api/guides/api-specific-auth | checked 2026-12-06] and Restricted list [docs | https://support.google.com/cloud/answer/13464325 | checked 2026-12-06]:
- Non-sensitive: `drive.file`, `drive.appdata` (appfolder), `drive.install`.
- Sensitive: `drive.apps.readonly`.
- Restricted: `drive`, `drive.readonly`, `drive.activity`, `drive.activity.readonly`, `drive.meet.readonly`, `drive.metadata`, `drive.metadata.readonly`, `drive.scripts`.
- Google recommends moving to `drive.file` for "Straightforward verification". [docs | https://developers.google.com/workspace/drive/api/guides/api-specific-auth | checked 2026-12-06]
- Catch: `drive.file` only sees files the app created or the user opened/shared with the app (Composio: "files the app creates or the user opens with it"). Many Composio Drive tools (list/search all files) would not work. [docs | https://docs.composio.dev/toolkits/googledrive.md | checked 2026-12-06] [inferred | from that scope definition | checked 2026-12-06]
- Google reviewers push narrower options (Picker API instead of Drive scopes). [community, 1 report, 2025 | https://security.googlecloudcommunity.com/security-validation-5/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical-6543 | checked 2026-12-06]

### 6. Gotchas
- All Gmail gotchas on redirect URIs, 10-domain limit, secret shown once, client auto-deletion, refresh tokens, Composio redirect domain, and the 2026 AI-agent rules apply equally to Drive. [docs | https://developers.google.com/workspace/drive/release-notes ; https://support.google.com/cloud/answer/15549257 | checked 2026-12-06]
- Drive-specific AI-agent note: "External AI agents calling REST APIs directly are limited to Standard Tier quotas regardless of tier" (Phase 2, from Feb 1, 2027). Drive MCP Standard Tier capped at 5,000 requests/day/project. [docs | https://developers.google.com/workspace/drive/release-notes ; https://developers.google.com/workspace/drive/api/guides/limits | checked 2026-12-06]
- Drive API quota: 1,000,000 quota units/min/project, 325,000/min/user/project; quotas measured in units since May 1, 2026; 750 GB/day upload per user. [docs | https://developers.google.com/workspace/drive/api/guides/limits | checked 2026-12-06]
- Picker: Google may require the Picker API with `drive.file` instead of broad scopes; one dev said Picker "was not working with Add-On". [community, 1 report, 2025 | https://security.googlecloudcommunity.com/security-validation-5/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical-6543 | checked 2026-12-06]

### 7. Blockers and what to do
- Same rejection reasons, appeal path and contact channel as Gmail. [docs | https://support.google.com/cloud/answer/13463817 | checked 2026-12-06]
- Drive-specific: app type not in the three allowed categories, or reviewer says `drive.file` + Picker is enough. Fix: narrow to `drive.file`, or justify why Picker/`drive.file` cannot work. [docs | https://developers.google.com/workspace/drive/api/guides/api-specific-auth | checked 2026-12-06] [community, 1 report, 2025 | https://security.googlecloudcommunity.com/security-validation-5/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical-6543 | checked 2026-12-06]

### 8. What an agent can do
- Same as Gmail: no API to create OAuth clients or brands (IAP API shut down March 19, 2026); console or browser automation only; `gcloud services enable drive.googleapis.com` style API enabling is scriptable. [docs | https://docs.cloud.google.com/iap/docs/programmatic-oauth-clients ; https://developers.google.com/workspace/guides/workspace-cli | checked 2026-12-06]
- With `drive.file`, the human-only parts shrink to: Google sign-in, domain/site ownership, ToS acceptance. No video, no payment. [inferred | from the brand-only path in https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification | checked 2026-12-06]

### 9. Composio note
- Google Drive (`GOOGLEDRIVE`) is under "Composio-managed OAuth available". (Separate toolkit "Google Drive Activity" is bring-your-own.) [docs | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06]
- Default scopes: `https://www.googleapis.com/auth/drive` (full, restricted) plus `userinfo.email`. Composio names `drive.metadata.readonly` and `drive.file` as narrower options. [docs | https://docs.composio.dev/toolkits/googledrive.md | checked 2026-12-06]
- Composio's page calls `drive.metadata.readonly` restricted, which matches Google. [docs | https://docs.composio.dev/toolkits/googledrive.md | checked 2026-12-06]
- Redirect URI and setup steps: same as Gmail. [docs | https://docs.composio.dev/toolkits/googledrive.md | checked 2026-12-06]

### 10. Not found / contradictions
- Same contradictions as Gmail (timelines, ToS, free CASA, domain-wide install).
- NOT FOUND: a first-hand 2025-2026 timeline for a Drive-only restricted app that finished; whether Composio's Drive tools work usefully with only `drive.file` (checked https://docs.composio.dev/toolkits/googledrive.md, which lists it as an option but does not say which tools break).
- Older (2023) report says a Tier 2 assessment was free via PwC for a Drive add-on; Google Groups (May 2024) reports PwC "ceased accepting new CASA requests". Treat free assessment as no longer available. [community, 2 reports, 2023-2024 | https://jamescui.substack.com/p/crack-googles-casa-review ; https://groups.google.com/g/google-apps-script-community/c/XgsHT2Fr7u8 | checked 2026-12-06]

### Schema feedback
- Drive shows the scope problem most clearly: the same app is "review for public use" or "heavy review" depending on one scope. A scope-tier table should be part of the Verdict.
- A "functional cost of the narrow scope" field is needed (`drive.file` passes review fast but breaks list/search tools).

---

### URLs fetched successfully (Google)
- https://support.google.com/cloud/answer/13463073 (WebFetch truncated; full text via curl)
- https://support.google.com/cloud/answer/13464321
- https://support.google.com/cloud/answer/13464325
- https://support.google.com/cloud/answer/13463817
- https://support.google.com/cloud/answer/13464323
- https://support.google.com/cloud/answer/13461325
- https://support.google.com/cloud/answer/13465431
- https://support.google.com/cloud/answer/7454865
- https://support.google.com/cloud/answer/7650096
- https://support.google.com/cloud/answer/10311615
- https://support.google.com/cloud/answer/15549945
- https://support.google.com/cloud/answer/15549257
- https://support.google.com/cloud/answer/15544987
- https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification
- https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification
- https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification
- https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance
- https://developers.google.com/identity/protocols/oauth2
- https://developers.google.com/gmail/api/auth/scopes (and its redirect target https://developers.google.com/workspace/gmail/api/auth/scopes)
- https://developers.google.com/drive/api/guides/api-specific-auth (and https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- https://developers.google.com/terms/api-services-user-data-policy
- https://developers.google.com/workspace/workspace-api-user-data-developer-policy
- https://developers.google.com/workspace/guides/quota-pricing
- https://developers.google.com/workspace/gmail/api/reference/quota
- https://developers.google.com/workspace/gmail/release-notes
- https://developers.google.com/workspace/drive/release-notes
- https://developers.google.com/workspace/sheets/release-notes
- https://developers.google.com/workspace/drive/api/guides/limits
- https://developers.google.com/workspace/guides/configure-mcp-servers
- https://developers.google.com/workspace/guides/workspace-cli
- https://workspace.google.com/terms/ai-tools/
- https://docs.cloud.google.com/iap/docs/programmatic-oauth-clients
- https://docs.cloud.google.com/iap/docs/deprecations/migrate-oauth-client
- https://www.appdefensealliance.org/standards/casa (loaded, but no tiers, prices or lab list on it)
- https://casa.tacsecurity.com/ (curl only)
- https://docs.composio.dev/toolkits/managed-auth.md
- https://docs.composio.dev/toolkits/gmail.md
- https://docs.composio.dev/toolkits/googledrive.md
- https://docs.composio.dev/docs/auth-configuration/custom-auth-configs.md
- https://docs.composio.dev/docs/auth-configuration/white-labeling.md
- https://docs.composio.dev/docs/authentication/white-labeling-authentication.md
- https://github.com/iterate-ch/cyberduck/issues/16192
- https://groups.google.com/g/google-apps-script-community/c/XgsHT2Fr7u8
- https://note.com/fair_badger8042/n/n87d94041ea6e?hl=en
- https://security.googlecloudcommunity.com/security-validation-5/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical-6543
- https://discuss.google.dev/t/oauth-app-verification-stuck-under-review-6-weeks-after-resubmission-no-trust-safety-response/401881
- https://startupfortune.com/how-to-pass-google-oauth-restricted-scope-verification-before-launch-day/
- https://jamescui.substack.com/p/crack-googles-casa-review
- https://www.switchlabs.dev/post/casa-tier-2-tier-3-security-review-providers-pricing-and-the-cheapest-option
- https://deepstrike.io/blog/google-casa-security-assessment-2025
- https://dev.to/dhrubojyoti/your-agent-uses-gmail-rest-apis-google-just-put-it-on-a-timer-34ff (used only to find the official pages)
- https://github.com/openclaw/gogcli/pull/1360
- https://hn.algolia.com/api/v1/search (HN comment search; items 50660286, 41122943, 47523069, 41898968)
- WebSearch result snippets only (pages not opened): https://github.com/AnswerDotAI/gclientid , https://daily.dev/posts/google-makes-the-machine-credential-scriptable-and-the-oauth-client-console-only-5mjokfjut

### URLs that failed to load (Google)
- https://appdefensealliance.dev/casa (301 to appdefensealliance.org; followed)
- https://appdefensealliance.dev/casa/casa-assessment (404)
- https://www.appdefensealliance.org/certify-your-app (404)
- https://casa.tacsecurity.com/ via WebFetch (403; curl worked)
- https://support.google.com/cloud/answer/13464326 and https://support.google.com/cloud/answer/13463818 ("Sorry, this page can't be found")
- https://medium.com/@vuhrmeister/casa-tier-2-audit-what-to-expect-63e8ece95d1b (403)
- https://medium.com/@dixit99304/google-oauth-verification-errors-explained-every-error-i-hit-publishing-a-gmail-api-app-with-e46119deeae5 (403)
- https://meetorbis.com/blog/how-we-passed-google-casa-tier-2-with-claude (blocked by fetch tool)
- https://pulse.appsscript.info/p/2026/10/mark-ai-agent-oauth-clients-as-agentic-for-google-workspace-mcp-by-november-11-2026/ (403)
- https://www.indiehackers.com/post/we-got-our-first-paid-user-and-were-still-stuck-in-google-s-audit-process-aaf1797deb (403)
- https://docs.composio.dev/docs/white-labeling-authentication.md (404)
- https://backend.composio.dev/api/v3.1/toolkits/gmail (401, needs API key)
- https://www.google.com/search?... (blocked)
- Reddit: no Reddit thread came up in three searches; none fetched.

---

# Meta

Research date: 2026-12-06. Read-only web research. No login, no account. Tag format: [level | url | checked date].
Note on sources: Meta serves its docs as JavaScript pages at developers.facebook.com/docs/... . The same pages also exist as plain markdown at developers.facebook.com/documentation/....md (listed in Meta's own llms.txt indexes). I fetched the .md form with curl where the JS page gave no text. Where I cite a .md URL, it is the same official page. Almost no Meta page shows a "last updated" date; I note it where one exists.

Big 2026 change to know first: as of late October 2026, new Meta apps cannot use "API setup with Instagram login". New apps get "Instagram API with Unified Login" (built on Facebook Login for Business, needs a business portfolio). This affects anyone creating a fresh app for an Instagram integration. Details in the Instagram section.

---

## Facebook Login

### 1. Verdict
- Difficulty: `review for public use` if you only need public_profile and email; `heavy review` for any other permission (user_* data, pages_*). Why: public_profile/email need no App Review but need Advanced Access + Live mode; every other permission needs per-permission App Review with screencasts, and Advanced Access needs Business Verification. [docs | https://developers.facebook.com/documentation/facebook-login/guides/permissions/review.md | checked 2026-12-06] [docs | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06]
- Clock 1 (first test connection, your own account): under 1 hour of work, if developer registration (phone + email code) goes smoothly. Apps start in Development mode and role users can grant any permission. [inferred | https://developers.facebook.com/documentation/development/build-and-test/app-modes.md | checked 2026-12-06 | from "All newly created apps start out in Development mode" + role users can grant any permission; no official time stated] Risk: phone/SMS verification loops can block registration for days. [community | https://communityforums.atmeta.com/discussions/Questions_Discussions/cant-complete-developer-registration---sms-code-not-received-after-device-not-re/1363217 | checked 2026-12-06 | 1 report Jan 19 2026 + 1 "same problem" reply Feb 23 2026]
- Clock 2 (any user can connect):
  - public_profile + email only: days to ~2 weeks. Driven by Business Verification time (no Meta figure found; see §10) and flipping to Live mode. [inferred | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06 | from "Business Verification is required to get Advanced Access" and Live mode rule; BV duration not found on a Meta page]
  - Any other permission: official "less than one week" / "within a week" per submission; community 2026 reports: Meta's dashboard now says "Most submissions are reviewed within 20 days", with real rounds 8-22 days; with 1-2 rejections, 1-3 months. [docs | https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction | checked 2026-12-06 | "It typically takes us less than one week to process your submission"; the same page adds review "often takes only 2–3 days" but "may take longer during peak periods" (re-checked by master 2026-12-06)] [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06 | "you should receive a decision within a week"] [community | https://www.saurabhdhar.com/blog/meta-app-review-20-days-2026-what-changed | checked 2026-12-06 | blog Jun 9 2026, updated Oct 7 2026; consultant selling review services] [community | https://www.tryadeli.com/blog/meta-app-review-time | checked 2026-12-06 | blog Sep 29 2026, updated Dec 1 2026; saw estimate move 10->20 business days on Nov 4 2026] [community | https://bundle.social/blog/meta-app-review-20-days | checked 2026-12-06 | blog Aug 4 2026; vendor selling pre-approved API]
  - What drives the spread: Business Verification status, rejections (each resubmission is a new round), how many permissions, messaging/sensitive scopes, Meta queue load. [inferred | https://www.saurabhdhar.com/blog/meta-app-review-rejected-twice-to-approval-case-study | checked 2026-12-06 | from case study: rejected May 20 2026, rejected Jun 14 2026, approved Jul 28 2026 (~10 weeks, 3 rounds)]
- Cost: no fee for registration, app creation, App Review or Business Verification found on any Meta page checked. [inferred | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06 | none of the fetched Meta pages (submission guide, access levels, business verification, DUC, DPA) mention a fee; absence of evidence, not a statement of "free"] Hidden cost: Data Protection Assessment says to "consult with legal, policy, and data security experts". [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/data-protection-assessment.md | checked 2026-12-06]

### 2. Who can use it before approval
- Development mode: only users with a role on the app (Administrator, Developer, Tester, Analytics). They can grant any permission; all features active for them. [docs | https://developers.facebook.com/documentation/development/build-and-test/app-modes.md | checked 2026-12-06 | "Apps in Development mode can only request permissions from role users"] [docs | https://developers.facebook.com/documentation/development/build-and-test/app-roles.md | checked 2026-12-06]
- Role caps: up to 500 admins; most apps up to 50 testers; apps linked to a verified business up to 500 analytics users + testers combined. [docs | https://developers.facebook.com/documentation/development/build-and-test/app-roles.md | checked 2026-12-06 | "Most apps, not linked, can have up to 50 testers."]
- Testers must be employees or under agreement to test for you. Admin/Developer/Analytics roles need a Meta Developer Account; Tester invites can go to regular users. [docs | https://developers.facebook.com/documentation/development/build-and-test/app-roles.md | checked 2026-12-06]
- Test users (fake FB accounts): limit 10 per app, but Meta says "We are temporarily removing the ability for apps to create new test users." Plan on real role users instead. [docs | https://developers.facebook.com/documentation/development/build-and-test/test-users.md | checked 2026-12-06]
- Standard Access (default for all permissions) = role users only. Advanced Access = everyone. [docs | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06 | "All Business, Consumer, and Gaming apps are automatically approved for Standard Access"]
- Data made in Development mode (e.g., test posts) becomes visible to everyone once you switch to Live. [docs | https://developers.facebook.com/documentation/development/build-and-test/app-modes.md | checked 2026-12-06]
- Token lifetime in testing: same as live. Short-lived user tokens "about one to two hours", long-lived "about 60 days"; Meta warns these may change. [docs | https://developers.facebook.com/documentation/facebook-login/guides/access-tokens.md | checked 2026-12-06] No separate testing-mode expiry found. NOT FOUND: checked https://developers.facebook.com/documentation/development/build-and-test/app-modes.md, https://developers.facebook.com/documentation/facebook-login/guides/access-tokens.md
- Warning screens for unapproved apps: NOT FOUND (no "unverified app" screen like Google's documented). checked https://developers.facebook.com/documentation/development/build-and-test/app-modes.md, https://developers.facebook.com/documentation/facebook-login/guides/permissions/review.md

### 3. The path
| # | Step | Actor | Time | Link |
|---|---|---|---|---|
| 1 | Have a Facebook account; register as Meta developer (accept Platform Terms, confirm code sent to phone and email, pick occupation) | you | 5-15 min if SMS works | [docs | https://developers.facebook.com/documentation/development/register.md | checked 2026-12-06 | "We will send a confirmation code to the phone number and email address"] |
| 2 | Create app at developers.facebook.com/apps/creation: name, contact email, pick use case "Authenticate and request data from users with Facebook Login", optionally connect a business portfolio | agent (logged-in browser) | 5 min | [docs | https://developers.facebook.com/documentation/development/create-an-app.md | checked 2026-12-06] |
| 3 | In Use cases > Facebook Login: add email (public_profile is required). Settings: Valid OAuth Redirect URIs, deauth callback | agent | 10 min | [docs | https://developers.facebook.com/documentation/development/create-an-app/facebook-login-use-case.md | checked 2026-12-06] |
| 4 | Test login with your own (role) account | agent/you | minutes | [docs | https://developers.facebook.com/documentation/development/build-and-test/app-modes.md | checked 2026-12-06] |
| 5 | App settings > Basic: display name, contact email, privacy policy URL, terms of service URL, user data deletion URL/instructions, 1024x1024 icon, category, app purpose | agent (you supply the policy pages) | 30 min + writing policies | [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06] |
| 6 | Connect a business portfolio and complete Business Verification in Business Manager (Business admin only; legal docs) | you, then wait | NOT FOUND officially; community hours to 14 business days | [docs | https://developers.facebook.com/docs/development/release/business-verification | checked 2026-12-06] |
| 7a | public_profile/email only: click "Increase access" for public_profile (Advanced Access) | agent | minutes | [docs | https://developers.facebook.com/documentation/development/create-an-app/facebook-login-use-case.md | checked 2026-12-06 | "To increase access for the public_profile permission ... click the Increase access button"] |
| 7b | Other permissions: make >=1 successful API call per permission within 30 days before submitting (logged within 2 days); record screencasts; write per-permission descriptions; app verification (test instructions/credentials); data handling questions; submit | you (screencast, legal answers) + agent (form filling) | 1-3 days prep (inferred) | [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06] |
| 8 | Meta reviews | wait | official under 1 week; community 2026: up to ~20 days per round | see §1 |
| 9 | Switch app to Live mode (toggle) after approval | agent | minutes | [docs | https://developers.facebook.com/documentation/development/build-and-test/app-modes.md | checked 2026-12-06 | "You should only switch the app to Live mode after you have completed app development and have completed App Review"] |
| 10 | Yearly: Data Use Checkup (admin); Data Protection Assessment if enrolled (60 days to answer) | you | hours | [docs | https://developers.facebook.com/docs/resp-plat-initiatives/individual-processes/data-use-checkup | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/data-protection-assessment.md | checked 2026-12-06] |

### 4. Requirements checklist
- Legal entity / Business Verification: depends. Required for Advanced Access ("Business Verification is required to get Advanced Access"). Not required if only role users use the app. [docs | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06] [docs | https://developers.facebook.com/docs/development/release/business-verification | checked 2026-12-06] Since June 12 2023, App Review for advanced access includes business verification + data handling questions. [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/content.md | checked 2026-12-06] Docs disagree a bit for public_profile/email (see §10).
- Documents for Business Verification: Meta dev docs do not list them; they point to the Business Help Center, which did not render for me. Community guides (2026) cite Meta's list: certificate/articles of incorporation, business registration/license, government business tax document, business bank statement, utility bill (address/phone only, not legal name). [docs | https://developers.facebook.com/docs/development/release/business-verification | checked 2026-12-06 | page says see Help Center "About Business Verification"] [community | https://saveoffice.io/blog/meta-business-verification-documents | checked 2026-12-06 | seen via search summary only, not fetched; tofuads.com and chatmitra.com guides in the same search agree] Help Center fetch failed: https://www.facebook.com/business/help/1095661473946872
- Verified domain: not found as a requirement for Facebook Login. App Domains field exists in Basic Settings. [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06] Domain verification can be one way to verify a business. [community | https://anylinga.com/blog/en/meta-business-verification-rejected-7-fixes.html | checked 2026-12-06 | 1 blog via search summary, not fetched directly]
- Privacy policy URL: required for App Review submission ("Complete App Settings"). [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06]
- Terms of service URL: "This field is required to switch your app to Live mode." [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06]
- Data deletion: privacy policy must tell users how to delete data; the callback is optional ("apps can implement a data deletion request callback"); Basic Settings has a User Data Deletion URL. [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback.md | checked 2026-12-06 | "all apps must inform users in their privacy policy how to request deletion of their data"]
- App icon: 1024x1024, required for Live mode and review; no Meta logos. [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06]
- Category, app purpose, display name, contact email: required for Live mode. Display name must not contain Facebook/FB/Instagram etc. [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06]
- Demo video (screencast): required per permission/feature in App Review. Not needed for public_profile/email alone. [docs | https://developers.facebook.com/docs/app-review/submission-guide/screen-recordings | checked 2026-12-06 | "Your submission must include screen recordings that demonstrate how to use your app to test every permission"]
- Reviewer test account: Meta tests with its own accounts; give access instructions and, if your app has its own login, test credentials. "Do not include your personal ... account's credentials." [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06]
- Security assessment: no paid third-party assessment found. Data Protection Assessment (questionnaire) for "apps accessing certain types of data", 60 days to complete. [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/data-protection-assessment.md | checked 2026-12-06]
- Other: >=1 successful API call per requested permission within 30 days; data handling questions; Platform Onboarding Terms on submit. [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06]

### 5. Scopes and what triggers review
- Free (no App Review): public_profile (always included) and email. [docs | https://developers.facebook.com/documentation/facebook-login/guides/permissions/review.md | checked 2026-12-06 | "Permissions That Do Not Require Review"] For non-role users they still need Advanced Access ("Increase access") and Live mode. [docs | https://developers.facebook.com/documentation/development/create-an-app/facebook-login-use-case.md | checked 2026-12-06] [docs | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06]
- Need App Review: user_age_range, user_birthday, user_friends, user_gender, user_hometown, user_likes, user_link, user_location, user_photos, user_posts, user_videos ("All of these permissions require App Review before you can publish your app and go live"). [docs | https://developers.facebook.com/documentation/development/create-an-app/facebook-login-use-case.md | checked 2026-12-06]
- Page permissions (pages_show_list, pages_read_engagement, pages_manage_posts ...) belong to other use cases (Pages / business). Use cases can be incompatible: "Authenticate and request data from users with Facebook Login" cannot be added to an app with "Manage everything on your Page". [docs | https://developers.facebook.com/documentation/development/create-an-app.md | checked 2026-12-06] Composio's Facebook toolkit default scopes are mostly pages_* (see §9).
- Facebook Login for Business: needs email/public_profile plus at least one other business permission, and Advanced access to public_profile before going live. [community | https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business | checked 2026-12-06 | official page, but this sentence seen only via a search summary; my direct fetch did not extract it]

### 6. Gotchas
- Use cases cannot be removed once added; app types cannot be changed. Wrong choice = new app. [docs | https://developers.facebook.com/documentation/development/create-an-app.md | checked 2026-12-06 | "Use cases cannot be removed"] [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/app-types.md | checked 2026-12-06 | "App types cannot be changed."]
- Limit: developer/admin role on max 15 apps not connected to a verified business (archived apps count). [docs | https://developers.facebook.com/documentation/development/create-an-app.md | checked 2026-12-06]
- Redirect URIs: Strict Mode "is required for all apps"; redirect must match the Valid OAuth Redirect URIs list. [docs | https://developers.facebook.com/documentation/facebook-login/security.md | checked 2026-12-06 | "Enabling Strict Mode is required for all apps."]
- Tokens: short-lived ~1-2 h, long-lived ~60 days; no OAuth refresh token; SDKs auto-extend on use; without SDK you must refresh manually or re-run login. Data access separately expires after 90 days of user inactivity. [docs | https://developers.facebook.com/documentation/facebook-login/guides/access-tokens.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/facebook-login/auth-vs-data.md | checked 2026-12-06]
- Unused permissions may expire after 90 days, even if approved. [docs | https://developers.facebook.com/documentation/facebook-login/guides/permissions.md | checked 2026-12-06 | "If your app does not use a permission for 90 days, that permission may expire."]
- Inactive app (90 days no logins, calls, or webhooks): all tokens invalidated; removed permissions need re-review. [docs | https://developers.facebook.com/documentation/development/maintaining-data-access.md | checked 2026-12-06]
- Changing Basic/Advanced settings after submitting may trigger re-review. [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06]
- Switching to Live early breaks the app even for role users if permissions are not yet approved. [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06]
- Rate limits: Platform rate limit "Calls within one hour = 200 * Number of Users" (app-wide, by daily active users). [docs | https://developers.facebook.com/docs/graph-api/overview/rate-limiting | checked 2026-12-06 | via WebFetch summary]
- App secret cannot be rotated by API; only in dashboard. [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06 | "It is not possible to programmatically rotate the app secret."]
- Submission limits: max 3 in progress; 15 per rolling 30 days per developer (30 per business portfolio). [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review.md | checked 2026-12-06]
- Facebook Login home page warns Like/Comment social plugins are no longer supported for European-region users. [docs | https://developers.facebook.com/docs/facebook-login | checked 2026-12-06]

### 7. Blockers and what to do
- Official common mistakes: "Your app is inaccessible"; "A screen recording of a permission or feature is missing"; "You are still developing your app"; "You are requesting a permission or feature you might need later"; "Facebook Login is not working or can't be located"; "You used a fake account". [docs | https://developers.facebook.com/docs/app-review/submission-guide/common-mistakes | checked 2026-12-06]
- Community-reported rejection texts: "We are unable to verify the permission(s) requested while testing your app"; "The test credentials that you provided do not work"; also privacy policy/data deletion URL behind a login wall or erroring. [community | https://github.com/xudi3235-ship-it/meta-app-review-checklist | checked 2026-12-06 | 1 GitHub checklist, 2026, consultant-authored; quotes not verified against Meta]
- Community: rejected although reviewer logs showed a successful login; 3 months and 15+ submissions. [community | https://www.teamblind.com/post/helpadvice-with-facebook-app-review-for-advanced-access-gs1pboj2 | checked 2026-12-06 | 1 report, undated, seen via search summary only]
- Resubmission: fix and submit again from App Review > Requests; each submission counts toward the limits. [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review.md | checked 2026-12-06] No formal App Review appeal page found. NOT FOUND: checked https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review.md, https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction, https://developers.facebook.com/docs/app-review/support/faqs (404), https://developers.facebook.com/docs/app-review/after-you-submit (no text rendered), https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/AR-FAQs.md (Page Not Found)
- Enforcement (after approval) appeals: developers.facebook.com/appeal; reply only from the app's Contact Email. [docs | https://developers.facebook.com/documentation/development/terms-and-policies/enforcement.md | checked 2026-12-06]
- Support response: community threads report no reply for weeks; one suggested workaround is the dashboard "Ask to AI" button. [community | https://developers.facebook.com/community/threads/320400731958800/ | checked 2026-12-06 | one 8-year-old thread with replies over many years; waits 14 days to 7 months; reply dates show no year] [community | https://developers.facebook.com/community/threads/902688032854555/ | checked 2026-12-06 | thread ~6 months old (about mid-2026); waits >2 weeks; one account suspended after submitting]

### 8. What an agent can do
- App creation by API: no documented, supported "create app" API for a normal developer app. The Business owned_apps edge says "an Application will be created" on POST with no parameters, but it returns only access_status and covers no use-case/product setup. Do not rely on it. [docs | https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/business/owned_apps.md | checked 2026-12-06] [inferred | https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/business/owned_apps.md | checked 2026-12-06 | return type access_status suggests a claim/access request, not full creation; untested]
- App config by API: POST /{app-id} can update app_domains, privacy_policy_url, terms_of_service_url, deauth_callback_url, contact_email, app_name and more. Redirect URIs, use cases, App Review and the Live toggle are not listed. [docs | https://developers.facebook.com/docs/graph-api/reference/application | checked 2026-12-06 | via WebFetch summary of the Updating section]
- Test users: Graph API endpoints exist, but creating new test users is "temporarily" disabled. [docs | https://developers.facebook.com/documentation/development/build-and-test/test-users.md | checked 2026-12-06]
- Everything else (use cases, OAuth settings, review submission, Live toggle) is dashboard-only. An agent with a logged-in browser can click through it. [inferred | https://developers.facebook.com/documentation/development/create-an-app.md | checked 2026-12-06 | all steps are documented only as dashboard UI]
- Walls: Facebook account login; phone + email confirmation codes at developer registration [docs | https://developers.facebook.com/documentation/development/register.md | checked 2026-12-06]; SMS loops reported [community | https://communityforums.atmeta.com/discussions/Questions_Discussions/cant-complete-developer-registration---sms-code-not-received-after-device-not-re/1363217 | checked 2026-12-06 | 2 users, Jan-Feb 2026]; Business Verification needs legal documents and a business admin [docs | https://developers.facebook.com/docs/development/release/business-verification | checked 2026-12-06]; screencasts of a real working app; legal/data-handling attestations; Platform Onboarding Terms acceptance [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06]. CAPTCHA: NOT FOUND in docs (checked https://developers.facebook.com/documentation/development/register.md, https://developers.facebook.com/documentation/development/create-an-app.md). 2FA: NOT FOUND as a documented developer requirement (same pages). Payment: none found.

### 9. Composio note
- Facebook is under "Composio-managed OAuth available" (not "Bring your own OAuth app"). Meta Ads (METAADS) is also managed. [docs | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06 | via WebFetch summary; page has no last_updated]
- Toolkit page: auth OAUTH2, managed = Yes, own app optional. Own-app steps: create a Meta app linked to a business portfolio, copy App ID/Secret, add redirect https://backend.composio.dev/api/v1/auth-apps/add (exact match), publish the app, create an auth config with "Use your own developer authentication". Default scopes: public_profile, email, business_management, pages_show_list, pages_read_engagement, pages_manage_posts, pages_manage_engagement, pages_read_user_content, pages_manage_metadata, pages_messaging, read_insights. Version 20261116_01, no date. [docs | https://docs.composio.dev/toolkits/facebook.md | checked 2026-12-06]
- Implication: these defaults are Pages/business permissions, so a BYO app for this toolkit is really a Pages/business app, not plain Facebook Login. All defaults except public_profile/email need App Review + Business Verification for non-role users. [inferred | https://docs.composio.dev/toolkits/facebook.md | checked 2026-12-06 | from default scope list + access-levels rules]

### 10. Not found / contradictions
- Review time: docs say "less than one week" (intro) and "within a week" (submission guide). The older Login Review page says "generally reviewed within 3 business days", "up to 7 days", and also "it may take several weeks". 2026 community sources quote the dashboard as "within 20 days" (one dates the change Jun 2 2026, another saw 10->20 business days on Nov 4 2026). The dashboard text is not on any public page I could load. [docs | https://developers.facebook.com/documentation/facebook-login/guides/permissions/review.md | checked 2026-12-06] [community | https://www.saurabhdhar.com/blog/meta-app-review-20-days-2026-what-changed | checked 2026-12-06] [community | https://www.tryadeli.com/blog/meta-app-review-time | checked 2026-12-06]
- Business Verification for public_profile/email: the access-levels page says new Consumer apps are "automatically approved for Advanced Access for the email and public_profile permissions" (switch manually), but also "Business Verification is required to get Advanced Access". Basic Settings says BV "is not required to Go Live". The Login use-case page shows a "Verification required" status for some permissions. Unclear if BV is needed for public_profile/email alone. [docs | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/development/create-an-app/facebook-login-use-case.md | checked 2026-12-06]
- Business Verification duration: NOT FOUND on a Meta page. checked https://developers.facebook.com/docs/development/release/business-verification, https://www.facebook.com/business/help/1095661473946872, https://www.facebook.com/business/help/2058515294227817 (help center returned only titles). Community guides say hours to 14 business days (unverified, via search summaries).
- The access-levels page says it is "only applicable to apps created using an App Type", while new apps are created with use cases. Which rules apply to use-case apps is not stated cleanly. [docs | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06]
- App Review FAQ: 404 / Page Not Found at both URLs tried.

### Schema feedback
- Clock 2 needs two tracks for Meta: (a) public_profile/email only (no App Review) and (b) any other permission. One range hides that.
- Business Verification is its own clock and needs its own human assets (legal docs, business admin). Worth its own line in the Verdict.
- Meta has ongoing duties after approval (annual Data Use Checkup, Data Protection Assessment, 90-day permission expiry, inactive-app cutoff). The schema has no "keeping it approved" section.
- "Warning screens" is a Google concept; Meta documents none. Keep the field but allow N/A.

---

## Instagram (Instagram API with Instagram Login; Instagram API with Facebook Login; and the new Unified Login)

Scope note: the Instagram Basic Display API (personal accounts) is gone: "The Instagram Basic Display API has been deprecated. All requests to the Instagram Basic Display API will return an error message." (changelog entry dated December 4, 2024). [docs | https://developers.facebook.com/documentation/instagram-platform/changelog.md | checked 2026-12-06] All current setups work only with professional (Business or Creator) accounts. [docs | https://developers.facebook.com/documentation/instagram-platform/overview.md | checked 2026-12-06]

Three setups today: [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login.md | checked 2026-12-06]
| | Unified Login (new, recommended) | Instagram Login | Facebook Login (for Business) |
|---|---|---|---|
| Users log in with | Instagram or Facebook | Instagram | Facebook |
| Facebook Page | not required | not required | required |
| Business portfolio | required | not required | depends |
| Token | Business Integration System User token | Instagram User token | Facebook User/Page token |
| Host | graph.facebook.com | graph.instagram.com | graph.facebook.com |
| Permissions | instagram_* | instagram_business_* | instagram_* + pages_* |

New apps cannot pick Instagram Login: "Newly created apps can't set up the Instagram API with Instagram Login." Existing Instagram Login apps keep working: "There is no end date yet." [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md | checked 2026-12-06] Developers report the dashboard banner "API setup with Instagram login is not available for newer apps. Your app uses API setup with Unified login instead." from late Oct 2026. [community | https://github.com/gitroomhq/postiz-app/issues/2350 | checked 2026-12-06 | issue Oct 29 2026] [community | https://github.com/marcorieser/statamic-instagram/issues/29 | checked 2026-12-06 | issue Nov 19 2026] [community | https://github.com/trypostit/trypost/issues/513 | checked 2026-12-06 | issue Nov 18 2026] [community | https://github.com/jsmrtn/craftagram/issues/101 | checked 2026-12-06 | issue Nov 25 2026] (4 independent projects.)

### 1. Verdict
- Difficulty: `heavy review`. Why: every Instagram permission needs per-permission App Review with screencasts, plus Business Verification, to serve accounts you don't own. New apps must also be owned by a business portfolio to get Unified Login. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06]
- Clock 1 (first test connection with your own professional account): about 1-2 hours, plus making the Instagram account professional and accepting a tester invite in Instagram web settings. Unified Login also needs a business portfolio before the setup tab appears. [inferred | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06 | from listed prerequisites; no official time]
- Clock 2 (any business can connect): roughly 3 weeks to 3 months in 2026. Official per round: "less than one week". Community 2026: rounds of 8-22 days, often 2-3 rounds. [docs | https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction | checked 2026-12-06] [community | https://www.saurabhdhar.com/blog/meta-app-review-rejected-twice-to-approval-case-study | checked 2026-12-06 | case study: 3 rounds May 20 - Jul 28 2026 for instagram_business_basic/content_publish/manage_comments] [community | https://onlysocial.io/instagram-app-review/ | checked 2026-12-06 | vendor blog 2026, via search summary only] Drivers: Business Verification, messaging scopes (reported as more sensitive), screencast quality, rejections, Meta queue load. [community | https://www.getphyllo.com/post/instagram-api-permissions-scopes | checked 2026-12-06 | vendor blog via search summary only]
- Shortcut: apps migrating from Instagram API with Facebook Login "might automatically be granted Advanced Access"; apps already holding Advanced Access to instagram_* don't need to re-request it for Unified Login. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions.md | checked 2026-12-06]
- Cost: no fee found (same pages as Facebook Login). [inferred | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06 | no fee mentioned in Instagram App Review or platform docs]

### 2. Who can use it before approval
- Standard Access (default) = only people with a role on the app: "Standard Access lets you test with people who have a role on your app." [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions.md | checked 2026-12-06]
- App Review table: app only for a business you own/manage -> Standard Access, App Review "Not required"; Tech Provider serving multiple businesses -> Advanced Access, "Required". [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]
- Test accounts: Unified Login needs "An Instagram professional account for testing. Test users aren't supported." Invite it as Instagram Tester; accept in Instagram web Settings > Website permissions > Apps and websites > Tester Invites. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06]
- Instagram Login (old apps): test account "must be public"; dashboard tokens are long-lived (60 days); login-flow tokens are short-lived (1 hour). [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started.md | checked 2026-12-06]
- Role caps and Development mode rules: same as Facebook Login §2. [docs | https://developers.facebook.com/documentation/development/build-and-test/app-roles.md | checked 2026-12-06]

### 3. The path (new app, Unified Login)
| # | Step | Actor | Time | Link |
|---|---|---|---|---|
| 1 | Meta developer registration (phone + email codes) | you | 5-15 min | [docs | https://developers.facebook.com/documentation/development/register.md | checked 2026-12-06] |
| 2 | Business portfolio (create in Business Manager) | you/agent | 10 min | [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06 | "The API setup with Unified login tab only appears for apps owned by a business portfolio"] |
| 3 | Create app with use case "Manage messaging & content on Instagram" (an older page says: Other > Business type > add Instagram product) | agent | 5 min | [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06] |
| 4 | Use cases > Customize > API setup with Unified login > Create new configuration (permissions, token expiry), set HTTPS redirect URL, copy Login URL with config_id | agent | 15 min | [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06] |
| 5 | Invite own IG professional account as Instagram Tester; accept in Instagram; generate test token | you (IG login) | 10 min | [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06] |
| 6 | Webhook callback + verify token (needed for messages/comments) | agent + your server | 30 min+ | [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06] |
| 7 | Build login button, code exchange, /me/assigned_instagram_accounts | you/agent (code) | hours-days | [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06] |
| 8 | Business Verification of the portfolio | you, then wait | NOT FOUND officially | [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06 | You are required to connect your app to a business that has completed Business Verification before you can publish your app (paraphrase of the page sentence)] |
| 9 | App settings: 1024x1024 icon, privacy policy URL, category, business email | agent | 30 min | [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] |
| 10 | >=1 successful call per permission (within 30 days), one screencast per permission, usage descriptions, reviewer instructions/credentials; submit via "Complete App Review" | you + agent | 1-3 days prep (inferred) | [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | checked 2026-12-06] |
| 11 | Review | wait | see Verdict | |
| 12 | Live mode | agent | minutes | [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting.md | checked 2026-12-06] |
| 13 | Yearly Data Use Checkup | you | hours | [docs | https://developers.facebook.com/docs/resp-plat-initiatives/individual-processes/data-use-checkup | checked 2026-12-06] |

### 4. Requirements checklist
- Legal entity / Business Verification: required to publish and for Advanced Access. [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06] [docs | https://developers.facebook.com/docs/graph-api/overview/access-levels | checked 2026-12-06] Documents: see Facebook Login §4 (not on a Meta page I could load).
- Tech Provider / Access Verification: Access Verification is retired: "Access Verification will no longer be required in the Tech Provider onboarding flow" (blog Oct 9 2026). Business Verification and App Review are still required. [docs | https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps/ | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/development/release/access-verification.md | checked 2026-12-06 | "Access Verification is no longer required."] Some pages still list it (No-use-case page, Instagram use-case page). [docs | https://developers.facebook.com/documentation/development/create-an-app/no-use-case.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/development/create-an-app/instagram-use-case.md | checked 2026-12-06]
- Business portfolio: required (Unified Login). [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting.md | checked 2026-12-06]
- Instagram professional account (Business or Creator). Facebook Page only for the Facebook Login setup. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login.md | checked 2026-12-06]
- Verified domain: NOT FOUND as a requirement. checked https://developers.facebook.com/documentation/instagram-platform/app-review.md, https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md
- Privacy policy URL: required. Terms of service: required for Live mode (general app rule). [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md | checked 2026-12-06]
- Data deletion request URL and deauthorize callback URL: set in Business login settings (Instagram Login setup). [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06]
- App icon 1024x1024, category, business email: required. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]
- Demo video: one screencast per permission/feature; English UI or captions. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]
- Reviewer access: step-by-step login and test instructions per platform; test credentials "If applicable". "Web or mobile Web is the only platform that currently supports Instagram API with Instagram Login." [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]
- Working webhook: community says messaging review fails without one. [community | https://singhamandeep.com/instagram-messaging-api-approval-getting-instagram_business_manage_messages-2026/ | checked 2026-12-06 | consultant blog 2026, via search summary only]
- Security assessment: no paid one found; DPA questionnaire if enrolled. [docs | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/data-protection-assessment.md | checked 2026-12-06]

### 5. Scopes and what triggers review
- All Instagram permissions get Standard Access free for role users. Advanced Access (App Review) is needed for anyone else. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]
- Instagram Login (instagram_business_*): Human Agent, instagram_business_basic, instagram_business_content_publishing (spelled ...content_publish on other pages), instagram_business_manage_comments, instagram_business_manage_messages; the create-app page also lists instagram_business_manage_insights. The old scope values (business_basic etc.) were deprecated Jan 27 2025. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/changelog.md | checked 2026-12-06]
- Facebook Login / Unified Login (instagram_*): instagram_basic, instagram_content_publish, instagram_manage_comments, instagram_manage_insights, instagram_manage_messages, instagram_manage_events, instagram_shopping_tag_products, branded-content permissions, pages_show_list, pages_read_engagement, business_management, ads_management, catalog_management, Human Agent, Instagram Public Content Access (hashtag search). [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions.md | checked 2026-12-06]
- Unified Login default configuration: instagram_basic + instagram_manage_messages (required), plus instagram_manage_comments, instagram_content_publish, ads_management, ads_read. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06]
- Dependencies: instagram_business_content_publish / manage_comments / manage_messages depend on instagram_business_basic; dependent permissions must be in the same submission. [docs | https://developers.facebook.com/documentation/development/permissions.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]
- Requesting a permission the app doesn't use = not approved. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]

### 6. Gotchas
- New apps: Instagram Login is not available; Unified Login only. Its tokens are system-user tokens on graph.facebook.com and don't work on graph.instagram.com, so code written for graph.instagram.com breaks. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md | checked 2026-12-06] [community | https://github.com/marcorieser/statamic-instagram/issues/29 | checked 2026-12-06 | test call returned "Invalid OAuth access token - Cannot parse access token" (code 190)]
- The Unified Login URL uses config_id, not scope. Developers saw "Invalid Scopes" when sending scope on new apps; one invalid scope (instagram_manage_insights) failed the whole login. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06] [community | https://github.com/gitroomhq/postiz-app/issues/2350 | checked 2026-12-06 | Oct 29 2026] [community | https://github.com/trypostit/trypost/issues/513 | checked 2026-12-06 | Nov 18 2026]
- One setup per app: "Your app can either use Facebook Login or Instagram Login but not both." [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/development/create-an-app/instagram-use-case.md | checked 2026-12-06]
- Redirect URI must exactly match the saved one: "This must be the same URI or we will reject the request." [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06]
- Instagram Login tokens: code valid 1 hour, single use; strip trailing "#_" from the code; short-lived token 1 h; long-lived 60 days; refresh only if the token is >=24 h old and still valid; "Tokens that have not been refreshed in 60 days will expire and can no longer be refreshed." [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login.md | checked 2026-12-06]
- Unified Login token expiry depends on the configuration. The token dies if the client removes the app or moves the IG account to another portfolio. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication.md | checked 2026-12-06] Community: configured to never expire. [community | https://github.com/marcorieser/statamic-instagram/issues/29 | checked 2026-12-06]
- Personal accounts fail: "(#10) Access is denied because the instagram account type is not business or creator." Messaging needs "Allow access to messages" turned on. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting.md | checked 2026-12-06]
- Rate limits: Business Use Case limit "Calls within 24 hours = 4800 * Number of Impressions" per app-user pair; messaging has its own per-second/per-hour limits. [docs | https://developers.facebook.com/documentation/instagram-platform/overview.md | checked 2026-12-06]
- Unified Login lacks at launch: Handover Protocol, switching personal->professional during login, login through the Instagram app. The API integration helper doesn't work with its tokens. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting.md | checked 2026-12-06]
- media_url is omitted for videos with copyrighted audio and for download-disabled reels since Jul 30 2026. [docs | https://developers.facebook.com/documentation/instagram-platform/changelog.md | checked 2026-12-06]

### 7. Blockers and what to do
- Same official common mistakes and resubmission path as Facebook Login §7. [docs | https://developers.facebook.com/docs/app-review/submission-guide/common-mistakes | checked 2026-12-06]
- The Instagram review flow requires the login button to be visible in the app and the screencast, following brand guidelines. [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06]
- Instagram-specific community rejection reasons: screencast never shows a real DM sent/received; no webhook; personal account used in the demo; DM use case not clearly business-to-customer. [community | https://singhamandeep.com/instagram-messaging-api-approval-getting-instagram_business_manage_messages-2026/ | checked 2026-12-06 | consultant blog, via search summary; not fetched directly]
- Case study: the same 3 permissions rejected twice (May 20, Jun 14 2026), approved Jul 28 2026. The page does not quote Meta's reasons. [community | https://www.saurabhdhar.com/blog/meta-app-review-rejected-twice-to-approval-case-study | checked 2026-12-06 | 1 consultant report]
- Support: before contacting, collect app ID, config_id, time, step, login type, error. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting.md | checked 2026-12-06] Response times: see Facebook Login §7 (weeks, often none).

### 8. What an agent can do
- Same as Facebook Login §8: no supported create-app API. All Instagram setup (use case, Unified Login configuration, tester invite, review) is dashboard UI. [inferred | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06 | every step is described as App Dashboard clicks]
- Extra walls: the tester invite must be accepted inside Instagram by the account owner; the Instagram account must be professional; business portfolio + Business Verification documents; screencasts of a working app. [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md | checked 2026-12-06]

### 9. Composio note
- Instagram is under "Composio-managed OAuth available". [docs | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06]
- Toolkit page: OAUTH2, managed = Yes. No own-app steps, no redirect URI, no default scopes on the page. FAQ: if reply-to-comment fails because the managed app lacks a permission, "use your own Meta OAuth app with that permission configured and approved" (instagram_manage_comments for Facebook Login, instagram_business_manage_comments for Instagram Business Login). Webhook subscriptions need the app Live, callback configured, Advanced Access and business verification. Business/Creator accounts only. Version 20261125_00, no date. [docs | https://docs.composio.dev/toolkits/instagram.md | checked 2026-12-06]
- Risk: the page names Instagram Business Login scopes, but new Meta apps can no longer set up Instagram Login. A BYO app created today would be Unified Login or Facebook Login. Whether Composio's Instagram auth config accepts a Unified Login app (config_id, system-user token): NOT FOUND. checked https://docs.composio.dev/toolkits/instagram.md, https://docs.composio.dev/toolkits/managed-auth.md [inferred | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md | checked 2026-12-06 | from the migration guide line that new apps cannot set up Instagram Login]

### 10. Not found / contradictions
- Instagram Login availability: the create-an-app and Instagram use-case pages still describe "API setup with Instagram login" being added automatically; the migration guide and 4 GitHub issues say new apps can't use it. The Instagram changelog (latest entry Jul 30 2026) has no entry announcing Unified Login or this change. [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/changelog.md | checked 2026-12-06]
- Permission spelling: instagram_business_content_publishing (Instagram App Review page) vs instagram_business_content_publish (create-app page, permissions reference). [docs | https://developers.facebook.com/documentation/instagram-platform/app-review.md | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md | checked 2026-12-06]
- Access Verification: retired per the Oct 2026 blog and the Access Verification page, but still listed as a Tech Provider step on the Instagram use-case and No-use-case pages. [docs | https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps/ | checked 2026-12-06] [docs | https://developers.facebook.com/documentation/development/create-an-app/instagram-use-case.md | checked 2026-12-06]
- Unified Login launch date: NOT FOUND. checked https://developers.facebook.com/documentation/instagram-platform/changelog.md, https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login.md, https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md. Community dates the switch to late Oct 2026.
- Review time: same disagreement as Facebook Login §10.

### Schema feedback
- Instagram is three OAuth setups with different hosts, tokens and scopes. One section forces mixing; the guide should start with a "which setup" row.
- Platform changes can remove an option for new apps only (Instagram Login). A "valid for apps created after <date>" field would help.
- "Who can use it before approval" should cover account-type limits (professional accounts only, tester invite accepted inside Instagram).

---

### URLs fetched successfully (Meta)
- https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review.md
- https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction
- https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md
- https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/content.md
- https://developers.facebook.com/docs/app-review/submission-guide/common-mistakes
- https://developers.facebook.com/docs/app-review/submission-guide/screen-recordings
- https://developers.facebook.com/docs/graph-api/overview/access-levels
- https://developers.facebook.com/docs/development/release/business-verification
- https://developers.facebook.com/documentation/development/release/access-verification.md
- https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps/
- https://developers.facebook.com/docs/development/release/tech-providers
- https://developers.facebook.com/docs/resp-plat-initiatives/individual-processes/data-use-checkup
- https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/data-protection-assessment.md
- https://developers.facebook.com/documentation/development/maintaining-data-access.md
- https://developers.facebook.com/documentation/development/build-and-test/app-modes.md
- https://developers.facebook.com/documentation/development/build-and-test/app-roles.md
- https://developers.facebook.com/documentation/development/build-and-test/test-users.md
- https://developers.facebook.com/documentation/development/create-an-app.md
- https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/app-types.md
- https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings.md
- https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback.md
- https://developers.facebook.com/documentation/development/register.md
- https://developers.facebook.com/documentation/development/terms-and-policies/enforcement.md
- https://developers.facebook.com/documentation/development/create-an-app/no-use-case.md
- https://developers.facebook.com/documentation/development/create-an-app/facebook-login-use-case.md
- https://developers.facebook.com/documentation/facebook-login/guides/permissions/review.md
- https://developers.facebook.com/documentation/facebook-login/guides/permissions.md
- https://developers.facebook.com/documentation/facebook-login/guides/access-tokens.md
- https://developers.facebook.com/documentation/facebook-login/auth-vs-data.md
- https://developers.facebook.com/documentation/facebook-login/security.md
- https://developers.facebook.com/docs/facebook-login
- https://developers.facebook.com/docs/graph-api/reference/application
- https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/business/owned_apps.md
- https://developers.facebook.com/docs/graph-api/overview/rate-limiting
- https://developers.facebook.com/docs/instagram-platform
- https://developers.facebook.com/documentation/instagram-platform/overview.md
- https://developers.facebook.com/documentation/instagram-platform/app-review.md
- https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app.md
- https://developers.facebook.com/documentation/development/create-an-app/instagram-use-case.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/permissions.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started.md
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/business-login-for-instagram.md
- https://developers.facebook.com/documentation/instagram-platform/changelog.md
- https://developers.facebook.com/documentation/development/permissions.md
- https://developers.facebook.com/docs/resp-plat-initiatives/individual-processes/app-review
- https://developers.facebook.com/documentation/instagram-platform/llms.txt
- https://developers.facebook.com/documentation/development/llms.txt
- https://developers.facebook.com/documentation/facebook-login/llms.txt
- https://docs.composio.dev/toolkits/managed-auth.md
- https://docs.composio.dev/toolkits/facebook.md
- https://docs.composio.dev/toolkits/instagram.md
- https://docs.composio.dev/toolkits/facebook
- https://docs.composio.dev/toolkits/instagram
- https://developers.facebook.com/community/threads/320400731958800/
- https://developers.facebook.com/community/threads/902688032854555/
- https://www.saurabhdhar.com/blog/meta-app-review-20-days-2026-what-changed
- https://www.tryadeli.com/blog/meta-app-review-time
- https://bundle.social/blog/meta-app-review-20-days
- https://www.saurabhdhar.com/blog/meta-app-review-rejected-twice-to-approval-case-study
- https://github.com/xudi3235-ship-it/meta-app-review-checklist
- https://communityforums.atmeta.com/discussions/Questions_Discussions/cant-complete-developer-registration---sms-code-not-received-after-device-not-re/1363217
- https://github.com/gitroomhq/postiz-app/issues/2350
- https://github.com/jsmrtn/craftagram/issues/101
- https://github.com/trypostit/trypost/issues/513
- https://github.com/marcorieser/statamic-instagram/issues/29

Seen only through WebSearch result summaries (not fetched directly; weaker evidence): saveoffice.io, anylinga.com, tofuads.com, chatmitra.com, onlysocial.io, getphyllo.com, singhamandeep.com, a teamblind.com post, and one sentence of facebook-login-for-business.

### URLs that failed to load (or gave no usable text) (Meta)
- https://www.facebook.com/business/help/1095661473946872 (title only)
- https://www.facebook.com/business/help/2058515294227817 (title only)
- https://developers.facebook.com/docs/app-review/after-you-submit (title only)
- https://developers.facebook.com/docs/app-review/support/faqs (HTTP 404)
- https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/AR-FAQs.md (Page Not Found)
- https://developers.facebook.com/documentation/resp-plat-initiatives/llms.txt (no usable entries)
- https://www.reddit.com/search.json and https://www.reddit.com/r/webdev/search.json (HTTP 403). WebSearch with site:reddit.com returned no Reddit threads. No Reddit reports collected.

---

# LinkedIn

Research date: 2026-12-06. Read-only. No logins. Page dates below are the page's own metadata (`ms.date` = author date, `updated_at` = last build/edit) as returned by the fetch.

Note on method: learn.microsoft.com pages came back near-verbatim (markdown with front-matter). LinkedIn Help pages, developer.linkedin.com, business.linkedin.com and third-party blogs came back as fetch-tool extractions, so quotes from those are as extracted. Reddit and Stack Overflow could not be fetched directly (blocked); Reddit reports below are second-hand via a vendor blog and are labelled so.

**The big split.** LinkedIn is two different guides in one:
- **Track A (self-serve):** Sign In with LinkedIn using OpenID Connect (`openid profile email`) + Share on LinkedIn (`w_member_social`). No review. This is exactly Composio's default LinkedIn scope set.
- **Track B (vetted/partner):** Community Management API (company Pages), Advertising API, Lead Sync, Conversions, Events, Matched Audiences, Audience Insights, Media Planning, Sales Navigator (SNAP), Talent (RSC etc.), Learning, Verified on LinkedIn Plus, Compliance. Business vetting, tiers, often weeks to months, some closed.

## LinkedIn

### 1. Verdict

- **Difficulty (Track A, member sign-in + personal posting):** `self-serve`. LinkedIn calls these "Open Permissions", "the only permissions that are available to all developers without special approval". [docs (ms.date 2025-06-24, updated_at 2026-06-03) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access | checked 2026-12-06]
- **Difficulty (Track B, Company Pages / ads / leads):** `heavy review` (Community Management, Advertising, Lead Sync: business vetting + tier upgrade with screencast) up to `partner/gated` (SNAP, Talent, Learning, Audience Insights, Media Planning, Company Intelligence, Compliance). Community Management is "only available to registered legal organizations for commercial use cases only". [docs (ms.date 2023-01-10, updated_at 2026-02-11) | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06]
- **Clock 1, first test connection (own account):**
  - Track A: about 15 minutes to a few hours if you already have a LinkedIn account and a Company Page you can pick. Products are added from the Products tab after app creation [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access | checked 2026-12-06]; community/vendor guides say both open products appear immediately [community (2+ reports, pages not fetched individually) | web search summary of several 2026 guides, e.g. https://dev.to/broke2builtai/how-to-post-to-linkedin-from-a-script-the-15-minute-oauth-walkthrough-2026-58fp, https://linkedapi.io/guides/linkedin-api-access | checked 2026-12-06]. Add time to create a Company Page if you have none (minutes; LinkedIn requires a Page to create an app, see section 3). Range is inferred [inferred | from the docs steps above | checked 2026-12-06].
  - Track B (Community Management): first call needs Development-tier approval first. No official lead time. See Clock 2.
- **Clock 2, production (any user can connect):**
  - Track A: same as Clock 1. No production review or user cap was found for the open products. [inferred | getting-access page lists no further approval for open permissions; no cap found on https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2 or https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin | checked 2026-12-06]
  - Track B, official statements: LinkedIn publishes **no** review time for Community Management or initial Advertising API access. Only these numbers exist: Ads Standard-tier upgrade "can take up to 30 business days" [docs (ms.date 2026-05-18, updated_at 2026-06-03) | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06]; vetting survey must be submitted "within 21 days" [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06]; restricted APIs "are evaluated on a case-by-case basis with no fixed timeline" [docs (updated_at 2026-10-19, view li-lms-2026-11) | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06]; Matched Audiences: "LinkedIn will contact you up to 60 days after the form submission only if we will identify meeting access criteria" [docs (updated_at 2026-02-11) | https://learn.microsoft.com/en-us/linkedin/marketing/lms-faq | checked 2026-12-06]; Talent: "notified ... via email only if you are accepted" [docs (help page, "last updated 9 months ago") | https://www.linkedin.com/help/linkedin/topics/6400/6401/112189 | checked 2026-12-06].
  - Track B, community reports (first-hand, dated):
    - 2021-11: Marketing platform request "in 'review in progress' for almost 2 weeks", no answer on the thread [community (1 report, 2021, old) | https://learn.microsoft.com/en-us/answers/questions/620666/linkedin-api | checked 2026-12-06].
    - 2026-07-20: Community Management request submitted, issue still "Awaiting LinkedIn approval" when fetched (no later update; may just be stale) [community (1 report, 2026) | https://github.com/msmalley/smalley-website/issues/31 | checked 2026-12-06].
    - 2026-11-04 / 2026-11-29 / 2026-12-01: three projects blocked waiting on Community Management review, no outcome yet [community (3 independent GitHub reports, 2026) | https://github.com/PlaybookMediaLLC/shots/issues/417 ; https://github.com/trypostit/trypost/pull/555 ; https://github.com/Derinbay-Labs/halimiz-podcast/issues/54 | checked 2026-12-06].
    - Reddit r/SaaS thread "I spent 3 weeks waiting for LinkedIn API approval"; a commenter says Community Management approval had taken 3 months and was still not approved [community (second-hand via vendor blog updated 2026-11-22; Reddit not fetched; post year not shown, likely 2026) | https://envoapi.com/blog/linkedin-api-key (cites https://www.reddit.com/r/SaaS/comments/1tk372k/) | checked 2026-12-06].
  - Track B, vendor blog estimates (not first-hand, low weight): 1-4 weeks or "10-20 days" (same page gives both) [community (vendor, 2026, sells approval service) | https://singhamandeep.com/linkedin-community-management-api-access/ | checked 2026-12-06]; "4-8 weeks at best and 3-4 months on average" (connectsafely.ai, Blotato), Phyllo "three to four months", SociaVault "4-12 weeks" [community (via WebSearch summaries only, pages not fetched; vendors, 2026) | https://connectsafely.ai/articles/linkedin-api-complete-guide-2026 ; https://www.blotato.com/blog/linkedin-api-pricing ; https://www.getphyllo.com/post/linkedin-api-access-in-2026-partner-program-approval-timeline-alternatives ; https://sociavault.com/blog/linkedin-api-free-2026 | checked 2026-12-06].
  - Plain reading: for Community Management plan **weeks to months, twice** (Development tier, then Standard tier with screencast). Real outcomes run from a few weeks to "no answer after 3+ months". The spread is driven by: legal entity + business email + Page super-admin verification all matching; use case fitting the approved list; complete form; screencast quality; whether LinkedIn asks follow-up questions (they "may result in a slight delay") [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06] [inferred | from rejection reasons on https://www.linkedin.com/help/linkedin/answer/a1449586/ | checked 2026-12-06].
- **Cost:** No API access fee found for open products or Marketing products. NOT FOUND (any fee): checked https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access, https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access, https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review. Verified on LinkedIn: Development and Lite tiers "Free", Plus "Contact us" [docs (updated_at 2026-08-17) | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/faq | checked 2026-12-06]. Learning API needs a purchased LinkedIn Learning licence or Learning Partner Program [docs (updated_at 2021-08-12) | https://learn.microsoft.com/en-us/linkedin/learning/getting-started/request-access | checked 2026-12-06]. Hidden costs: Ads API Standard tier assumes real ad accounts (ad spend is the advertiser's) [inferred | from https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/getting-started | checked 2026-12-06].

### 2. Who can use it before approval

- **Track A:** NOT FOUND: any user cap, test-user list, or "unverified app" warning screen for the open products. Checked https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access, https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2, https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin, https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow. Community guides treat them as usable by any member immediately [community (2+ vendor/dev guides, 2026) | web search summaries (see section 1) | checked 2026-12-06].
- **Community Management Development tier** (the default after first approval): "500 API calls for an app for 24 hrs", "100 API calls per member of an App for 24 hrs", BATCH_GET "No API calls allowed", social-action webhooks "Push notifications disabled". Must finish integration within twelve months [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06]; FAQ: "If you don't apply for Standard tier within twelve months, we'll remove your API access due to inactivity" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/lms-faq | checked 2026-12-06].
- **Advertising API Development tier:** read unlimited ad accounts you administer; edit up to 5 ad accounts; create 1 test ad account via API; real ad accounts must be mapped to the app in the portal [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06] [docs (ms.date 2022-12-16, updated_at 2026-02-11) | https://learn.microsoft.com/en-us/linkedin/marketing/getting-started | checked 2026-12-06].
- **Verified on LinkedIn Development tier:** "Only app administrators can be queried", "Use in production: Not allowed" [docs (updated_at 2026-10-14) | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/guides/quickstart | checked 2026-12-06].
- **Test profiles (Marketing):** up to five test member profiles, created manually, clearly labelled "Test Profile at [company]", no interaction with real members [docs (updated_at 2026-05-15) | https://learn.microsoft.com/en-us/linkedin/marketing/tips-to-get-started | checked 2026-12-06].
- **Token lifetime in testing:** no separate testing-mode lifetime found. Access tokens are 60 days everywhere [docs (updated_at 2026-05-15) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06].

### 3. The path

Track A (Composio default scopes):

| # | Step | Actor | Time | Link |
|---|---|---|---|---|
| 1 | Have a LinkedIn member account (real; "using a fake LinkedIn account is a violation of our terms") | you | minutes (existing) | https://www.linkedin.com/help/linkedin/answer/a526048 [docs (help page, extracted) | https://www.linkedin.com/help/linkedin/answer/a526048 | checked 2026-12-06] |
| 2 | Have or create a LinkedIn Company Page. Needed at app creation ("A LinkedIn Company Page is required to create the app") | you (agent with logged-in browser could fill the form) | 5-15 min | [docs (updated_at 2026-04-15) | https://learn.microsoft.com/en-us/linkedin/dma/member-data-portability/member-data-portability-member/ | checked 2026-12-06] [docs (ms.date 2026-02-16) | https://learn.microsoft.com/en-us/linkedin/marketing/quick-start | checked 2026-12-06] |
| 3 | Developer Portal > My apps > Create app: app name, LinkedIn Page, privacy policy URL, logo (square, at least 100px on one side), accept legal terms | agent (logged-in browser) / you for legal acceptance | 5 min | [docs (help page "last updated 3 months ago") | https://www.linkedin.com/help/linkedin/answer/a1667239 | checked 2026-12-06] [docs (logo rule) | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/guides/quickstart | checked 2026-12-06] |
| 4 | Optional for Track A, required for most vetted products: Settings > Verify > Generate URL, send to Page super admin | agent generates URL; **you** (super admin) approve | minutes to 30 days ("Your Page super admin has 30 days to verify") | [docs (help page "3 years ago") | https://www.linkedin.com/help/linkedin/answer/a1665329 | checked 2026-12-06] |
| 5 | Products tab: request "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn", accept terms | agent (logged-in browser) | 1-2 min, granted without review | [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access | checked 2026-12-06] |
| 6 | Auth tab: copy Client ID/Secret; add redirect URL (Composio: `https://backend.composio.dev/api/v1/auth-apps/add`) | agent | 2 min | [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06] [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06] |
| 7 | Run OAuth once with your own account (or use Token Generator) | you (consent) | 2 min | [docs (ms.date 2025-06-10) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/developer-portal-tools | checked 2026-12-06] |

Track B (Community Management, for Company Page posting/analytics):

| # | Step | Actor | Time | Link |
|---|---|---|---|---|
| 1 | Create a **new** app with no other products or pending requests (Community Management "requires that it be the only product") | agent (browser) | 5 min | [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06] |
| 2 | Page super admin verifies the app | you | up to 30 days window | [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] [docs | https://www.linkedin.com/help/linkedin/answer/a1665329 | checked 2026-12-06] |
| 3 | Request Community Management API Development tier; fill access form (legal name, registered address, website, privacy policy, business email); verify business email | you (legal facts, inbox) | 30-60 min | [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] |
| 4 | Complete the auto-generated vetting survey within 21 days | you | under 1 hour | [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06] |
| 5 | LinkedIn review: "Access Form Review", "Identity Vetting", "App Review" statuses | wait | no published time; community: weeks to 3+ months | [docs (help page "6 months ago") | https://www.linkedin.com/help/linkedin/answer/a1449586/ | checked 2026-12-06] |
| 6 | Build and test on Development tier (500 calls/app/day) | agent/you | your build time, max 12 months | [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06] |
| 7 | Standard tier form + narrated, downloadable screencast of each use case + test credentials for reviewers | you | hours to days to prepare | [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] |
| 8 | LinkedIn Standard review | wait | NOT FOUND official time; checked https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review, https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide, https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | |
| 9 | (Some partners) Technical Sign Off demo with LinkedIn Business Development (28 requirements CM-001..CM-028) | you | scheduled by LinkedIn | [docs (ms.date 2026-03-25; page says LinkedIn "is in the process of rolling out" this) | https://learn.microsoft.com/en-us/linkedin/marketing/community-management/integration-requirements-community-management | checked 2026-12-06] |

### 4. Requirements checklist

| Item | Track A (OIDC + Share) | Track B (Community Management; Lead Sync similar) |
|---|---|---|
| Legal entity / business verification | Not required (NOT FOUND any such rule; checked https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access, https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2, https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin) | **Required**: "registered legal organizations"; reviewer checks "Verified organization" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] [docs (ms.date 2026-08-07) | https://learn.microsoft.com/en-us/linkedin/marketing/lead-sync/getting-access-leadsync | checked 2026-12-06] |
| LinkedIn Company Page | **Required** to create any app [docs | https://learn.microsoft.com/en-us/linkedin/dma/member-data-portability/member-data-portability-member/ | checked 2026-12-06] [docs | https://www.linkedin.com/help/linkedin/answer/a1667239 | checked 2026-12-06] | Required, and must belong to the same organization ("Invalid Company Page" is a rejection reason) [docs | https://www.linkedin.com/help/linkedin/answer/a1449586/ | checked 2026-12-06] |
| Page super-admin verification of app | NOT FOUND as required for open products (checked https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access, https://www.linkedin.com/help/linkedin/answer/a548360/associate-an-app-with-a-linkedin-page) | **Required** [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] |
| Verified domain / website | Not required (NOT FOUND) | **Required**: "Verified organization website and domain address" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] |
| Business email (verified) | Not required (NOT FOUND) | **Required**; "Personal email addresses won't pass the vetting process" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] |
| Privacy policy | Asked for in the Create app form; whether the field is mandatory: NOT CONFIRMED (help page extraction lists it as a step) [docs | https://www.linkedin.com/help/linkedin/answer/a1667239 | checked 2026-12-06] | **Required**; "Valid privacy policy" checked at Standard tier [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] |
| Terms of service | NOT FOUND as a required asset (checked https://www.linkedin.com/help/linkedin/answer/a1667239, https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review) | NOT FOUND |
| Logo | **Required** at app creation; square, at least one side 100px or larger [docs | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/guides/quickstart | checked 2026-12-06] [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06] | same |
| App name | Must not include "LinkedIn" or "Microsoft" names or logos (e.g. "Linked" or "In") [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] | same; "Invalid App Name" is a rejection reason [docs | https://www.linkedin.com/help/linkedin/answer/a1449586/ | checked 2026-12-06] |
| Demo video | Not required | **Required** at Standard tier: high resolution, downloadable, only your app's screens, narration recommended [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06]. Ads Standard tier also needs a demo video of campaign create/edit/optimise [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06] |
| Reviewer test account | Not required | **Required** at Standard tier: "test credentials for our reviewers" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06] |
| Security assessment | NOT FOUND | NOT FOUND as a paid/third-party assessment; there is a compliance review (data storage limits, 24h/48h caching rules) and a Technical Sign Off demo [docs (updated_at 2026-02-02) | https://learn.microsoft.com/en-us/linkedin/marketing/data-storage-requirements | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management/integration-requirements-community-management | checked 2026-12-06] |
| Other | - | Approved use case only; no social-feed displays, no sales/recruiting/ad-targeting use of member data [docs (updated_at 2025-08-29) | https://learn.microsoft.com/en-us/linkedin/marketing/restricted-use-cases | checked 2026-12-06] |

### 5. Scopes and what triggers review

- **Free, self-serve:** `openid`, `profile`, `email` (Sign In with LinkedIn using OpenID Connect) and `w_member_social` (Share on LinkedIn: "Post, comment and like posts on behalf of an authenticated member") [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access | checked 2026-12-06]. `profile` = id, name, picture; `email` may be absent ("optional and may not be included in all responses") [docs (updated_at 2024-08-08) | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2 | checked 2026-12-06]. OIDC "does not verify user identities and should not be marketed as such" [docs | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2 | checked 2026-12-06].
- **Free after accepting terms, restricted audience:** Member Data Portability (`r_dma_portability_self_serve`) for EEA/Switzerland members only; must use LinkedIn's default Page, not your own [docs | https://learn.microsoft.com/en-us/linkedin/dma/member-data-portability/member-data-portability-member/ | checked 2026-12-06]. Verified on LinkedIn Development/Lite (`r_profile_basicinfo`, `r_verify`) [docs | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/faq | checked 2026-12-06], but see section 10 (Development tier currently "not available to request").
- **Vetted, Development then Standard tier:** Community Management (`w_organization_social`, `r_organization_social`, `rw_organization_admin`, `r_organization_followers`, `r_basicprofile`, `r_member_postAnalytics`, `r_member_profileAnalytics`, the `*_feed` scopes, etc.); Advertising API (`r_ads`, `rw_ads`, `r_ads_reporting`, `r_organization_admin`, boost scopes from version 202610) [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06].
- **Vetted, single tier:** Lead Sync (`r_marketing_leadgen_automation`), Conversions (`rw_conversions`), Events Management (`r_events`, `rw_events`; described as "self-serve API product on request") [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06].
- **Restricted / partner only:** Matched Audiences, Audience Insights, Media Planning (all need Advertising API first) [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06]; SNAP (`r_sales_nav_*`) "We are not currently accepting new partners" [docs (ms.date 2025-05-22) | https://learn.microsoft.com/en-us/linkedin/sales/ | checked 2026-12-06]; Talent RSC/Apply Connect via partner form and signed agreement [docs (updated_at 2026-11-28) | https://learn.microsoft.com/en-us/linkedin/talent/recruiter-system-connect | checked 2026-12-06]; Learning via licence/partner, 2-legged [docs | https://learn.microsoft.com/en-us/linkedin/learning/getting-started/request-access | checked 2026-12-06]; Verified on LinkedIn Plus "Requires business partnership" [docs | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/faq | checked 2026-12-06].
- **Closed:** Company Intelligence API "not currently accepting new applications" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06]; `r_member_social`, `r_full_profile` closed [docs | https://learn.microsoft.com/en-us/linkedin/marketing/lms-faq | checked 2026-12-06]; Compliance (`r_compliance`, `w_compliance`) "Access is closed" [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access | checked 2026-12-06].
- **2-legged (client credentials):** "Your application cannot access these APIs by default"; not available for Marketing APIs [docs (ms.date 2022-12-07) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/client-credentials-flow | checked 2026-12-06].
- **Pages Data Portability (DMA):** scope `r_dma_admin_pages_content` for Page admins [docs (updated_at 2026-12-04) | https://learn.microsoft.com/en-us/linkedin/dma/pages-data-portability-overview | checked 2026-12-06]. How access is granted: NOT FOUND on the fetched part of https://learn.microsoft.com/en-us/linkedin/dma/pages-data-portability-overview.

### 6. Gotchas

- **Redirect URLs:** must be absolute; query parameters are ignored when matching (`.../callback?id=1` is treated as `.../callback`); cannot contain `#`; added "via HTTPS"; `redirect_uri` "must match one of the Redirect URLs defined in your application configuration"; mismatch gives 401 "Redirect_uri doesn't match" [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06]. Whether `http://localhost` is accepted: NOT FOUND (checked https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow).
- **Consent is all-or-nothing:** "the user must consent to all of them and may not select the individual scopes" [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06].
- **Scope change kills old tokens:** "If you request a different scope than the previously granted scope, all the previous access tokens are invalidated" [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06]. Users must re-auth when app scopes change [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06].
- **Access token 60 days, no refresh token for self-serve apps:** "all access tokens are issued with a 60-day lifespan"; "Programmatic refresh tokens are available for a limited set of partners" [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06]; refresh tokens for "all approved Marketing Developer Platform (MDP) partners", valid 365 days fixed from first auth (not rolling) [docs (ms.date 2025-05-31, updated_at 2025-10-08) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/programmatic-refresh-tokens | checked 2026-12-06]. So a Track A app must send users back through OAuth every 60 days. Silent re-auth works only if the member is still logged in to linkedin.com and the token has not yet expired [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06]. Community confirms no `refresh_token` field for `w_member_social`-only apps [community (2 reports, 2026, via WebSearch summary, not fetched individually) | https://github.com/getmunin/munin/pull/1011 ; https://aws-sensei.cloud/posts/2026-07-01-linkedin-oauth-reauth/ | checked 2026-12-06].
- **Auth code lives 30 minutes; 2-legged token 30 minutes** [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/client-credentials-flow | checked 2026-12-06].
- **Token size:** ~500 chars; plan for 1000 [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06].
- **Community Management must be alone on its app.** Request button is grayed out if the app has any other product or pending request (e.g. Share) [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06] [docs (updated_at 2026-05-15) | https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview | checked 2026-12-06]. Consequence: a CM-only app cannot also get "Sign In with LinkedIn using OpenID Connect", so requesting `openid` fails on that app [community (2 reports, same project, Nov 2026) | https://github.com/trypostit/trypost/issues/534 ; https://github.com/trypostit/trypost/pull/555 | checked 2026-12-06]. Apps that need personal posting and Page posting end up with two LinkedIn apps [community (2 independent reports, 2026) | https://github.com/PlaybookMediaLLC/shots/issues/417 ; https://github.com/msmalley/smalley-website/issues/31 | checked 2026-12-06].
- **Rejected CM app is burned:** "You won't be able to re-apply for Development tier access with your existing app"; create a new app [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06]. Exception: "Insufficient Details" gets a Reapply button on the same app [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06].
- **App-to-Page link is permanent:** "Apps are permanently associated with a specific LinkedIn Page and cannot be transferred" [docs (help page "3 months ago") | https://www.linkedin.com/help/linkedin/answer/a548360/associate-an-app-with-a-linkedin-page | checked 2026-12-06].
- **Rate limits:** daily, reset at midnight UTC; app-level and member-level; "Standard rate limits are not published"; see the app's Analytics tab after one call; 429 on breach; email alert at 75% of app quota, 1-2 h delay [docs (ms.date 2025-06-18) | https://learn.microsoft.com/en-us/linkedin/shared/api-guide/concepts/rate-limits | checked 2026-12-06]. Share on LinkedIn: Member 150 requests/day, Application 100,000 requests/day [docs (ms.date 2021-02-05, updated_at 2023-12-14) | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin | checked 2026-12-06]. Refresh-token use also has a per-app daily quota shown in Analytics [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/developer-portal-tools | checked 2026-12-06]. Composio's shared LinkedIn app "has strict rate limits" (no numbers) [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06].
- **Share docs use the legacy `/v2/ugcPosts` endpoint** [docs | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin | checked 2026-12-06]; Marketing docs use versioned `/rest/` APIs with a `Linkedin-Version` header, each version supported 12 months; version 202601 sunsets 2027-01-15 [docs | https://learn.microsoft.com/en-us/linkedin/marketing/tips-to-get-started | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06].
- **Data storage limits (Marketing):** other members' profile data max 24h cache; member social activity 48h [docs | https://learn.microsoft.com/en-us/linkedin/marketing/data-storage-requirements | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/marketing/restricted-use-cases | checked 2026-12-06].
- **Roles matter at runtime:** org calls need the member to hold a Page role (e.g. ADMINISTRATOR); ad calls need an ad account role; Page access cannot be granted via API [docs | https://learn.microsoft.com/en-us/linkedin/marketing/getting-started | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/marketing/quick-start | checked 2026-12-06].
- **Composio-only claim:** "`w_member_social` and `r_organization_admin` cannot be used together" [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06]. NOT FOUND in LinkedIn's own docs (checked https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access, https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow).

### 7. Blockers and what to do

- **Official rejection reasons** (status definitions): Incomplete Access Request Form; Unapproved Use Case; Fail Email Verification; Fail Organization Verification ("legally registered, active entity"); Invalid Company Website; Invalid Company Page (Page belongs to a different org); Organization doesn't meet access requirements; Invalid Privacy Policy; Invalid Screencast; Invalid App Name; Not in Compliance with Data Restrictions [docs | https://www.linkedin.com/help/linkedin/answer/a1449586/ | checked 2026-12-06].
- **Ads tier upgrade trap:** "Do not apply for a tier upgrade for data or analytics use cases only — these requests are rejected." Standard is only needed to create ads for more than 5 ad accounts [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06].
- **Community-reported causes:** applying as an individual or unregistered project, Page/legal-name mismatch, vague use case, screencast missing a use case [community (1 vendor page, 2026, not first-hand) | https://singhamandeep.com/linkedin-community-management-api-access/ | checked 2026-12-06]; prior products on the app (grayed-out button) [community (2 reports, 2026) | https://github.com/PlaybookMediaLLC/shots/issues/417 ; https://github.com/msmalley/smalley-website/issues/31 | checked 2026-12-06].
- **Appeal:** for identity-vetting denials, submit a "Vetting Appeal" at https://www.linkedin.com/help/linkedin/ask/dsapi (enter Client ID, Form Type = Vetting Appeal, pick the API program) [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06]. For CM use-case rejections the documented path is a new app and a new request [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06].
- **Contact:** Developer Support form (same URL, Form Type = Developer Support) [docs | https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide | checked 2026-12-06]; restricted APIs: "contact Developer Support for status updates" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06]; RSC/Talent: your LinkedIn Business Development contact [docs | https://learn.microsoft.com/en-us/linkedin/talent/recruiter-system-connect | checked 2026-12-06].
- **Typical response time:** NOT FOUND for Developer Support tickets or appeals (checked https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide, https://www.linkedin.com/help/linkedin/answer/a1449586/). Talent partner form: "significant volume of inquiries leading to delayed responses and we cannot promise a formal agreement" [docs (business.linkedin.com, extracted) | https://business.linkedin.com/talent-solutions/ats-partners/partner-application | checked 2026-12-06].

### 8. What an agent can do

- **API to create apps:** only the partner **Provisioning API** (`POST https://api.linkedin.com/v2/provisionedApplications`, sets name, description, redirect URLs), which needs a parent app configured by "a LinkedIn Partner Engineering representative" and 2-legged tokens [docs (updated_at 2024-07-29) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/provisioning-api | checked 2026-12-06]. It is documented for Talent/ATS partners. No public self-serve API, CLI or manifest for creating apps or requesting products was found [inferred | from https://learn.microsoft.com/en-us/linkedin/shared/authentication/provisioning-api, https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide (portal-only steps), https://www.linkedin.com/help/linkedin/answer/a526048 | checked 2026-12-06].
- **Agent with a logged-in browser can:** create the app, upload a logo, add redirect URLs, request the two open products, copy credentials, generate the Page-verification URL, use the Token Generator / Token Inspector [inferred | all are portal form actions per https://www.linkedin.com/help/linkedin/answer/a1667239, https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow, https://learn.microsoft.com/en-us/linkedin/shared/authentication/developer-portal-tools | checked 2026-12-06]. Token introspection is an API (`POST /oauth/v2/introspectToken`) [docs (ms.date 2023-11-22) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/token-introspection | checked 2026-12-06].
- **Walls (human needed):**
  - LinkedIn login. 2FA/CAPTCHA/phone checks on login: NOT FOUND in docs (checked https://www.linkedin.com/help/linkedin/answer/a526048); LinkedIn commonly challenges new or automated logins [inferred | general platform behaviour, not verified for this task | checked 2026-12-06].
  - Real account only: fake accounts break terms [docs | https://www.linkedin.com/help/linkedin/answer/a526048 | checked 2026-12-06]; test profiles "must create the profiles manually and not via automated means, such as scripts" [docs | https://learn.microsoft.com/en-us/linkedin/marketing/tips-to-get-started | checked 2026-12-06].
  - Page super-admin approval of the verification URL (a person who is super admin) [docs | https://www.linkedin.com/help/linkedin/answer/a1665329 | checked 2026-12-06].
  - Accepting legal terms (API Terms, Marketing API Terms) [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06].
  - Track B: legal entity facts, business email inbox verification, screencast with narration, reviewer test credentials [docs | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | checked 2026-12-06].
  - No payment wall and no ID-document upload found for API access (NOT FOUND, checked https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review, https://learn.microsoft.com/en-us/linkedin/marketing/lead-sync/getting-access-leadsync, https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access).

### 9. Composio note

- **LinkedIn (`LINKEDIN`)**: listed under **"Composio-managed OAuth available (139)"** [docs (page has no last_updated) | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06]. Toolkit page: "Composio-managed OAuth available? Yes", version 20261124_00 [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06].
- **LinkedIn Ads (`LINKEDIN_ADS`)**: listed under **"Bring your own OAuth app (548)"**; toolkit page says "Composio-managed OAuth available? No" [docs | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06] [docs | https://docs.composio.dev/toolkits/linkedin_ads.md | checked 2026-12-06]. Bringing your own here means Advertising API vetting (Track B).
- Own-app setup (LinkedIn toolkit): Create app with name, Company Page URL, logo, accept legal terms; copy Client ID/Secret from Auth tab; add redirect URL `https://backend.composio.dev/api/v1/auth-apps/add` which "must exactly match the `oauth_redirect_uri` field in your Composio auth config"; default scopes `openid`, `profile`, `email`, `w_member_social`; reason to use own app: avoid shared rate limits and show own name/logo [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06].
- Composio tools that post as an organization need `w_organization_social` or `rw_organization_admin` [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06], which are Community Management scopes [docs | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access | checked 2026-12-06]. Because a CM app cannot also hold the OIDC product, an own-app auth config for Page actions probably must drop `openid profile email` [inferred | from https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide and https://github.com/trypostit/trypost/issues/534; not tested against Composio | checked 2026-12-06].

### 10. Not found / contradictions

- **Help Center vs docs on open products:** Help topic page says "When you create an app, the products, Share on LinkedIn and Sign In with LinkedIn, are automatically enabled" [docs | https://www.linkedin.com/help/linkedin/topics/6400/6401/112189 | checked 2026-12-06]; developer docs say you request/add them from the Products tab [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2 | checked 2026-12-06]. Probably the help page is older; treat "add from Products tab, instant" as current.
- **Verified on LinkedIn:** overview says "Try it Now - It only takes 10 minutes" [docs (updated_at 2026-10-14) | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/overview | checked 2026-12-06] while the Development-tier quickstart warns "This version of the API is not available to request. New access and upgrade options will be announced soon" [docs (updated_at 2026-10-14) | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/guides/quickstart | checked 2026-12-06]. Same day, contradictory.
- **Refresh tokens:** auth-code page says "limited set of partners"; refresh page says "all approved MDP partners"; Verified on LinkedIn FAQ says its tokens come with 1-year refresh tokens [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/programmatic-refresh-tokens | checked 2026-12-06] [docs | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/faq | checked 2026-12-06]. The refresh page's own sample shows `"expires_in": 86400` (1 day) and `"refresh_token_expires_in": 525600` (not 365 days in seconds), which contradicts its 60-day / 365-day text [docs | https://learn.microsoft.com/en-us/linkedin/shared/authentication/programmatic-refresh-tokens | checked 2026-12-06].
- **Requirement for page verification on open products:** NOT FOUND either way (checked https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access, https://www.linkedin.com/help/linkedin/answer/a548360/associate-an-app-with-a-linkedin-page, https://www.linkedin.com/help/linkedin/answer/a1665329).
- **Official approval time for Community Management (either tier) and initial Advertising API:** NOT FOUND (checked https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review, https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide, https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access, https://learn.microsoft.com/en-us/linkedin/marketing/lms-faq, https://learn.microsoft.com/en-us/linkedin/marketing/quick-start).
- **Exact app-level rate limits for OIDC endpoints:** NOT FOUND; "Standard rate limits are not published" [docs | https://learn.microsoft.com/en-us/linkedin/shared/api-guide/concepts/rate-limits | checked 2026-12-06].
- **Composio scope-conflict claim** (`w_member_social` + `r_organization_admin`): only on Composio's page, not in LinkedIn docs.
- **Doc vs community on time:** docs promise nothing (except Ads upgrade "up to 30 business days"); community reports range 2 weeks (2021) to 3+ months unresolved (2026). Vendor blogs disagree with each other (1-4 weeks vs 3-4 months).
- **SNAP partner page:** https://business.linkedin.com/sales-solutions/partners/become-a-partner returned Sales Navigator CRM-integration content ("only available for Sales Navigator Advanced Plus users"), not a partner application; the docs page says SNAP is closed to new partners [docs | https://learn.microsoft.com/en-us/linkedin/sales/ | checked 2026-12-06].
- **Who can connect a Track A app with Composio's managed app vs own app:** no difference in user eligibility found; difference is rate limits and branding only [docs | https://docs.composio.dev/toolkits/linkedin | checked 2026-12-06].

### Schema feedback

- LinkedIn needs a **per-product (or per-scope-bundle) verdict**. One "Difficulty" line hides that Composio's default scopes are instantly self-serve while Page/ads features are heavy review or closed. Suggest: "Verdict for the scopes Composio requests by default" plus a table of other tiers.
- Add a field for **"must be the only product on the app" / app-splitting**. This shapes architecture (two client IDs) and interacts with the Composio auth config.
- Add **"approval is per app, and a rejection burns the app"**. That is a major retry cost not covered by "appeal".
- Add **"two-stage approval" (dev tier then production tier)** with separate clocks. Clock 2 here is really Clock 2a + 2b.
- Add **"closed / not accepting applications"** as a difficulty value distinct from partner/gated (SNAP, Company Intelligence, Compliance, `r_member_social`).
- Add **"organisational asset with a different owner"** (Page super admin) to the actor list: it is neither "you" (the developer) nor "wait".
- Token section should have a slot for **"no refresh token unless partner"**; it is the main day-60 failure mode.

---

URLs fetched successfully:
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access
- https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2
- https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin
- https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access (served as view=li-lms-2026-11)
- https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview
- https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/programmatic-refresh-tokens
- https://learn.microsoft.com/en-us/linkedin/shared/api-guide/concepts/rate-limits
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/client-credentials-flow
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/authentication
- https://learn.microsoft.com/en-us/linkedin/marketing/quick-start
- https://learn.microsoft.com/en-us/linkedin/marketing/getting-started
- https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/getting-started
- https://learn.microsoft.com/en-us/linkedin/marketing/integrations/ads/ads-overview
- https://learn.microsoft.com/en-us/linkedin/marketing/lead-sync/getting-access-leadsync
- https://learn.microsoft.com/en-us/linkedin/learning/getting-started/request-access
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/developer-portal-tools
- https://learn.microsoft.com/en-us/linkedin/shared/api-guide/best-practices/application-development
- https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/provisioning-api
- https://learn.microsoft.com/en-us/linkedin/marketing/restricted-use-cases
- https://learn.microsoft.com/en-us/linkedin/marketing/data-storage-requirements
- https://learn.microsoft.com/en-us/linkedin/marketing/tips-to-get-started
- https://learn.microsoft.com/en-us/linkedin/marketing/lms-faq
- https://learn.microsoft.com/en-us/linkedin/marketing/community-management/integration-requirements-community-management
- https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/overview
- https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/guides/quickstart
- https://learn.microsoft.com/en-us/linkedin/consumer/integrations/verified-on-linkedin/faq
- https://learn.microsoft.com/en-us/linkedin/sales/
- https://learn.microsoft.com/en-us/linkedin/talent/recruiter-system-connect
- https://learn.microsoft.com/en-us/linkedin/dma/member-data-portability/member-data-portability-member/
- https://learn.microsoft.com/en-us/linkedin/dma/pages-data-portability-overview (partial: content cut in extraction)
- https://learn.microsoft.com/en-us/linkedin/shared/authentication/token-introspection
- https://www.linkedin.com/help/linkedin/answer/a548360/associate-an-app-with-a-linkedin-page
- https://www.linkedin.com/help/linkedin/answer/a1665329
- https://www.linkedin.com/help/linkedin/answer/a1667239
- https://www.linkedin.com/help/linkedin/answer/a1449586/
- https://www.linkedin.com/help/linkedin/answer/a526048
- https://www.linkedin.com/help/linkedin/topics/6400/6401/112189
- https://developer.linkedin.com/ (landing page only, no rules)
- https://business.linkedin.com/talent-solutions/ats-partners/partner-application
- https://business.linkedin.com/sales-solutions/partners/become-a-partner (loaded, but content was a Sales Navigator CRM page)
- https://docs.composio.dev/toolkits/managed-auth.md
- https://docs.composio.dev/toolkits/linkedin (+ .md raw)
- https://docs.composio.dev/toolkits/linkedin_ads.md
- https://learn.microsoft.com/en-us/answers/questions/620666/linkedin-api
- https://envoapi.com/blog/linkedin-api-key
- https://singhamandeep.com/linkedin-community-management-api-access/
- https://github.com/DawitBK/DCC/issues/37
- https://github.com/msmalley/smalley-website/issues/31
- https://github.com/Derinbay-Labs/halimiz-podcast/issues/54
- https://github.com/trypostit/trypost/issues/534
- https://github.com/trypostit/trypost/pull/555
- https://github.com/PlaybookMediaLLC/shots/issues/417
- https://github.com/fossasia/eventyay-socialmedia/issues/60
- https://github.com/dannickstark/Obsidian-Social-media-management/issues/102
- https://api.stackexchange.com/2.3/search/advanced (unauthenticated search; titles only, no LinkedIn approval-time posts found)
- https://api.github.com/search/issues (unauthenticated search)

URLs that failed to load:
- https://www.linkedin.com/developers/ (303 redirect to www.developers.linkedin.com, then 301 to developer.linkedin.com; final page loaded)
- https://learn.microsoft.com/en-us/linkedin/shared/api-guide/faq/faq (404)
- https://learn.microsoft.com/en-us/linkedin/marketing/events-management/events-overview (404)
- https://community.fabric.microsoft.com/t5/Desktop/Connecting-to-LinkedIn-via-API/m-p/4727169 (403)
- https://stackoverflow.com/questions/79476435/... and /79615910/... (fetch tool cannot reach stackoverflow.com)
- https://www.reddit.com/search/?q=linkedin+community+management+api (fetch tool cannot reach reddit.com); Reddit JSON fetch was not attempted further (blocked by permission policy)
- https://backend.composio.dev/api/v3/toolkits/linkedin (401, needs API key)
- Not fetched (only seen via WebSearch summaries): connectsafely.ai, blotato.com, getphyllo.com, sociavault.com, social-api.ai, dev.to walkthrough, linkedapi.io, getmunin PR 1011, aws-sensei.cloud

---

# X

Research date: 2026-12-06. Read-only research. No login, no account, no payment.
Big picture: X has no app review. The gate is money (prepaid credits) and account standing, not approval. The free tier is gone for new developers.

## X (formerly Twitter)

### 1. Verdict

- Difficulty: `self-serve`. No app review step exists in the official signup flow. But every API call is paid from prepaid credits, so a payment card is a hard requirement in practice.
  - Official flow is three steps: "sign up, create an app, and save your credentials". No approval step is listed. [docs | https://docs.x.com/x-api/getting-started/getting-access | checked 2026-12-06]
  - Pricing page: "The X API uses **pay-per-usage** pricing. No subscriptions". [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
- Clock 1 (first test connection on your own account): about 15 to 60 minutes. Most of it is buying credits and setting up User authentication settings.
  - Docs list no wait. [docs | https://docs.x.com/x-api/getting-started/getting-access | checked 2026-12-06]
  - Community: "go from nothing to a working key in about fifteen minutes" (OpenTweet guide, updated July 2026); "the slow part is billing" (TwitterAPIs blog, updated 2026-11-11). 2 independent reports, both from vendors that sell X API alternatives, so they have a motive to stress friction. [community | https://opentweet.io/how-to/get-x-api-key ; https://www.twitterapis.com/blogs/how-to-get-twitter-api-key | checked 2026-12-06]
  - The upper end of the range is my estimate. It covers phone verification and card setup. [inferred | from the steps above plus the PPU Agreement phone rule in section 4]
- Clock 2 (production, any X user can connect): the same as Clock 1. There is no production review, no user cap and no test-user list (see section 2).
  - What creates spread:
    - (a) X account problems: no verified phone or email, a locked account, or a suspension.
    - (b) Payment card problems.
    - (c) "Standalone app" or "client-not-enrolled" errors from Project setup (see section 6).
    - (d) Needing Enterprise-only features or policy exceptions. That path is sales-led and its timing was NOT FOUND.
  - [inferred | from docs getting-access + developer-guidelines + community threads in section 6]
  - Some community sources still describe a review of minutes to days. They are older guides (2025 to early 2026) or vendor pages, and the current official docs do not mention one. TwitterAPIs says the old flow was "Apply, write a use-case essay, wait for review" and the new one is "Accept the agreement, complete a short profile, create an app". [community | https://www.twitterapis.com/blogs/how-to-get-twitter-api-key | checked 2026-12-06]
- Cost:
  - No subscription and no free tier for new signups. Pay-per-use credits are bought up front in console.x.com. [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
  - Sample rates on today's page:
    - Reads: Posts read $0.005 per resource. User read $0.010. DM Event read $0.010.
    - Writes: Post create $0.015 per request. Post create with URL $0.200. Post create (summoned reply) $0.010.
    - Owned Reads (your own data, app owner only) $0.001.
    - [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
  - Cap: "Pay-per-usage plans are capped at **3 million Post reads per monthly billing cycle**". Above that you need Enterprise. [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
  - Free credit incentives: $20 after the first card and first purchase (changed 2026-10-13: adding a card alone no longer qualifies), plus a match of the first auto-recharge up to $50. These credits expire after 3 months. Both still require you to pay first. [docs | https://docs.x.com/x-api/getting-started/free-credits | checked 2026-12-06]
  - Free scaled access exists only for "Public Utility" apps, granted case by case by the X Dev Platform team. You request it from a live Exhibit listing. "It is not a way to skip review". [docs | https://docs.x.com/exhibit | checked 2026-12-06]
  - Enterprise price is not public. NOT FOUND: checked https://docs.x.com/x-api/getting-started/pricing , https://docs.x.com/forms/enterprise-api-interest
  - Timeline from the official changelog:
    - Pay-per-use pilot 2025-10-20.
    - Pay-per-use launch 2026-02-06. "Recently active Legacy Free tier users receive a one-time $10 voucher. Basic and Pro plans remain available" at launch.
    - Price update 2026-04-20.
    - [docs | https://docs.x.com/changelog | checked 2026-12-06]
  - Legacy Basic ($200/mo) and Pro ($5,000/mo) were retired after 2026-06-01 and 2026-09-01. The source is a vendor blog quoting @XDevelopers posts. I could not open the X announcements, and the docs changelog does not list these retirements. [community, 1 detailed report | https://www.twitterapis.com/blogs/x-api-pricing-change-2026 | checked 2026-12-06]

### 2. Who can use it before approval

- There is no "before approval" state. Once the app exists and has credits, any X user can authorize it. [inferred | no review, user cap or test-user concept appears in getting-access, developer-apps, OAuth 2.0 authorization-code or developer-portal docs]
- User cap or test-user list: NOT FOUND. Checked https://docs.x.com/fundamentals/developer-apps , https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code , https://docs.x.com/fundamentals/developer-portal
- Unverified-app warning screen: NOT FOUND. Composio's walkthrough shows a normal consent screen ("check the app name and permissions, and click Authorize app"). [community/vendor docs | https://docs.composio.dev/toolkits/twitter | checked 2026-12-06]
- Without credits, calls fail with `402 Payment Required` (`.../credits-depleted`, includes `billing_url`). [docs | https://docs.x.com/x-api/fundamentals/response-codes-and-errors | checked 2026-12-06]
- Token lifetimes are the same for every app (there is no "testing mode"):
  - Access token: 2 hours. "the access token ... will only stay valid for two hours unless you've used the `offline.access` scope". [docs | https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code | checked 2026-12-06]
  - Refresh token: "about 6 months, single-use". [docs | https://docs.x.com/fundamentals/authentication/oauth-2-0/oauth-1-0a-token-exchange | checked 2026-12-06]
- Self-serve limits that apply to everyone who is not Enterprise:
  - API replies only when "summoned" (the original author @mentioned you or quoted your Post). Max 1 cashtag per Post. [docs | https://docs.x.com/x-api/posts/manage-tweets/integrate | checked 2026-12-06]
  - "Following, Likes, and Quote-Posts via the API have been removed from all self-serve tiers" (2026-04-20). [docs | https://docs.x.com/changelog | checked 2026-12-06]
  - Block user is "Enterprise plan only". [docs | https://docs.x.com/x-api/llms.txt (Block User entry) | checked 2026-12-06]

### 3. The path

| # | Step | Actor | Time | Link |
|---|------|-------|------|------|
| 1 | Have an X account with a confirmed email and a verified phone. The phone is required to buy credits. | you | minutes; longer if the account is locked | https://docs.x.com/developer-terms/ppu-agreement |
| 2 | Sign in at console.x.com and accept the Developer Agreement and Policy | you (legal acceptance) | 1-5 min | https://docs.x.com/x-api/getting-started/getting-access |
| 3 | "Complete your profile": "Provide basic information about how you'll use the API" | agent could type it; you own the answers | 2-5 min | https://docs.x.com/x-api/getting-started/getting-access |
| 4 | Create App: name, description, use case. Composio's guide also says to select a Project under Project Access and pick an environment. | agent (logged-in browser) | 2 min | https://docs.x.com/fundamentals/developer-apps ; https://docs.composio.dev/toolkits/twitter |
| 5 | Save credentials right away. They are "only displayed once". | agent | 1 min | https://docs.x.com/x-api/getting-started/getting-access |
| 6 | User authentication settings: enable OAuth 2.0, set type "Web App, Automated App or Bot" (confidential), callback URL(s), Website URL, permissions | agent | 5 min | https://docs.x.com/fundamentals/developer-apps ; https://docs.composio.dev/toolkits/twitter |
| 7 | Billing: add a card, buy credits, set a spending limit, optionally auto-recharge | you (card, phone, money) | 5-10 min | https://docs.x.com/x-api/getting-started/pricing |
| 8 | Build the authorize URL and complete the consent flow on your own account | agent + you (consent click) | minutes | https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code |
| 9 | Production: nothing to submit. Optional: list on Exhibit and request Public Utility credits. | wait (Public Utility only; timing NOT FOUND) | n/a | https://docs.x.com/exhibit |

Times are my estimates. [inferred | from the number of form steps in the docs above]

### 4. Requirements checklist

- Legal entity or business verification: **not required** for self-serve. The PPU Agreement lets individuals buy: "be at least 18 years old or the age of majority". [docs | https://docs.x.com/developer-terms/ppu-agreement | checked 2026-12-06]
- Verified phone number: **required to buy credits**, so required in practice. "A verified phone number is required to purchase Credits." [docs | https://docs.x.com/developer-terms/ppu-agreement | checked 2026-12-06]
- Email verification: likely. A search snippet of X's "Developer account support" page says email and phone "may be needed" and mentions a "Verify your X Developer Account" email. That page failed to load for me (HTTP 402), so this is unverified. [community/search snippet only | https://developer.x.com/en/support/x-api/developer-account1 | checked 2026-12-06]
- Payment card: **required** to make any call. Prepaid cards do not earn the incentive credits. [docs | https://docs.x.com/x-api/getting-started/free-credits | checked 2026-12-06]
- Use case description: **required** at signup ("how you'll use the API") and at app creation ("name, description, and use case"). [docs | https://docs.x.com/x-api/getting-started/getting-access | checked 2026-12-06]
  - A minimum length is NOT FOUND in docs. One vendor page claims at least 250 characters, but that describes the old flow. [community, 1 | search result for https://www.twitterapis.com/blogs/how-to-get-twitter-api-key | checked 2026-12-06]
- Verified domain: **not required**. NOT FOUND any domain check: checked https://docs.x.com/fundamentals/developer-apps , https://docs.x.com/x-api/getting-started/getting-access
- Website URL: **required field** in user authentication settings, per Composio ("Enter your public **Website URL**"). X docs say the app name and website URL appear as the Post source label. [community/vendor docs | https://docs.composio.dev/toolkits/twitter | checked 2026-12-06] [docs | https://docs.x.com/x-api/posts/manage-tweets/integrate | checked 2026-12-06]
- Privacy policy / Terms of Service URL: required or not is NOT FOUND in the console docs (checked https://docs.x.com/fundamentals/developer-apps , https://docs.x.com/x-api/getting-started/getting-access). The Developer Guidelines require a privacy policy link in support-automation DMs. [docs | https://docs.x.com/developer-guidelines | checked 2026-12-06]
- Logo: not required. NOT FOUND as a requirement (same pages).
- Demo video: **not required**. There is no review to submit one to. [inferred | no review step in docs]
- Reviewer test account: **not required**. Same reason. [inferred]
- Security assessment: **not required**. Docs note X "may audit your compliance up to once per year". [docs | https://docs.x.com/developer-guidelines | checked 2026-12-06]
- Automated (bot) accounts: must turn on the "Automated" label, disclose the operator in the bio, and link to a human-managed account. [docs | https://docs.x.com/developer-guidelines | checked 2026-12-06]
- Commercial or government use: "Government use | Requires Enterprise tier". The guidelines also say "free tier is non-commercial only", but no free tier exists any more (see section 10). [docs | https://docs.x.com/developer-guidelines | checked 2026-12-06]

### 5. Scopes and what triggers review

- No scope triggers review. All OAuth 2.0 scopes are self-serve. [inferred | no review process in any fetched doc]
- Documented scopes: tweet.read, tweet.write, tweet.moderate.write, users.email, users.read, follows.read, follows.write, offline.access, space.read, mute.read, mute.write, like.read, like.write, list.read, list.write, block.read, block.write, bookmark.read, bookmark.write, dm.read, dm.write, media.write, broadcast.read, broadcast.write. [docs | https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code | checked 2026-12-06]
- The OpenAPI spec (v2.175) adds scopes the guide does not list: calls.join/read/write, developer.read/write, media.library.read/write, saved_search.read/write. [docs | https://docs.x.com/openapi.json | checked 2026-12-06]
- What limits you is tier and price, not scope:
  - follows.write and like.write exist, but follow and like writes are removed from self-serve (2026-04-20). [docs | https://docs.x.com/changelog | checked 2026-12-06]
  - block.write maps to an "Enterprise plan only" endpoint. [docs | https://docs.x.com/x-api/llms.txt | checked 2026-12-06]
- Reading user data such as timelines, mentions, bookmarks and DMs works on pay-per-use; no Enterprise tier is needed. You pay per resource: DM Event read $0.010, Post read $0.005, Owned Reads $0.001. Rate limits per user: reverse-chronological home timeline 180/15min; DM lookup 15/15min. [docs | https://docs.x.com/x-api/getting-started/pricing ; https://docs.x.com/x-api/fundamentals/rate-limits | checked 2026-12-06]
- Media upload is v2 `POST /2/media/upload` with OAuth 2.0 user token scope `media.write`. OAuth 1.0a is no longer needed for it. [docs | https://docs.x.com/x-api/media/upload-media (security: OAuth2UserToken media.write) | checked 2026-12-06]

### 6. Gotchas

- **OAuth 1.0a is gone for new apps.**
  - "OAuth 1.0a is disabled for newly created apps and is scheduled to be retired on January 31, 2027." [docs | https://docs.x.com/x-api/getting-started/getting-access | checked 2026-12-06]
  - The cutoff date is not in the docs. Community reports quote the console: "OAuth 1.0a is not available for apps created on or after December 1, 2026", error code 220. 3 GitHub issues, 2026-12-01 to 2026-12-04. [community, 3 | https://github.com/gitroomhq/postiz-app/issues/2525 ; https://github.com/gitroomhq/postiz-app/issues/2543 ; https://github.com/getopenpost/openpost/issues/572 | checked 2026-12-06]
  - Any tool that still asks for API Key/Secret plus Access Token/Secret will not work with a new app.
- **Wrong credentials.** The API Key/Secret is not the OAuth 2.0 Client ID/Secret. The app type must be confidential ("Web App, Automated App or Bot") to get a Client Secret. "Native App and Single page Apps are public clients". [docs | https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code | checked 2026-12-06] [vendor docs | https://docs.composio.dev/toolkits/twitter | checked 2026-12-06]
- **Callback URL rules:**
  - Exact match, "including trailing slashes".
  - "Maximum of **10 callback URLs** per app".
  - https in production.
  - For local dev "use `http://127.0.0.1` (not `localhost`)".
  - A mismatch returns error 415 "Callback URL not approved for this client application."
  - [docs | https://docs.x.com/fundamentals/developer-apps | checked 2026-12-06]
- **Auth code expires in 30 seconds.** "You will have to exchange it with an access token within 30 seconds". [docs | https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code | checked 2026-12-06]
- **Refresh tokens are single-use.** Each refresh returns a new refresh token, and the one you sent stops working. Save it before using the new access token, and allow one refresh per user at a time. No refresh token is issued without `offline.access`. [docs | https://docs.x.com/fundamentals/authentication/oauth-2-0/oauth-1-0a-token-exchange | checked 2026-12-06]
- **Credentials shown once.** Regenerating invalidates the old ones. Grace-period rotation (1h to 7d) exists since 2026-12-01. [docs | https://docs.x.com/x-api/getting-started/getting-access ; https://docs.x.com/changelog | checked 2026-12-06]
- **Rate limits are per user (user tokens) and per app (Bearer).** Examples: POST /2/tweets 10,000/24h per app and 100/15min per user; recent search 450/15min per app and 300/15min per user. A 429 body says `limit_scope` app or user. [docs | https://docs.x.com/x-api/fundamentals/rate-limits | checked 2026-12-06]
- **Billing is its own limit:**
  - 402 when credits run out.
  - 429 `usage-capped` when the monthly cap is hit.
  - A spending limit blocks calls until the next cycle.
  - Auto-recharge fires at most once per 5 minutes, so bursty use can still run out.
  - [docs | https://docs.x.com/x-api/getting-started/pricing ; https://docs.x.com/x-api/fundamentals/response-codes-and-errors | checked 2026-12-06]
- **Same resource is billed once a day.** Deduplication is per 24-hour UTC day and is a "soft guarantee". [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
- **A URL costs 13x more.** A Post containing a URL costs $0.20 vs $0.015 for a plain Post. X staff said the aim was to reduce spam. GIGAZINE reported this as a 1,900% increase (2026-04-22). [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06] [community, 1 news | https://gigazine.net/gsc_news/en/20260422-x-api-link-price-up/ | checked 2026-12-06]
- **Projects vs standalone apps.**
  - Docs still say you must "set up a Project ... and created a developer App within that Project". [docs | https://docs.x.com/x-api/posts/manage-tweets/integrate | checked 2026-12-06]
  - Composio's guide says to "select at least one existing project under Project Access". [vendor docs | https://docs.composio.dev/toolkits/twitter | checked 2026-12-06]
  - Many 2026 forum threads report pay-per-use consoles with "No Create Project button", "Standalone App only", and 403 or `client-not-enrolled` on v2 calls. I saw 7+ distinct thread titles in search results, Feb to Jul 2026. I could not open them: devcommunity.x.com returns 403 to non-browser clients. [community, 7+ titles via search index only | https://devcommunity.x.com/t/no-create-project-button-in-new-pay-per-use-developer-console/258337 ; https://devcommunity.x.com/t/pay-per-use-standalone-app-only-no-projects-section-v2-access-denied-client-not-enrolled/260458 ; https://devcommunity.x.com/t/standalone-app-only-client-not-enrolled-on-v2-search-need-project-enrollment/263121 ; https://devcommunity.x.com/t/new-pay-per-use-account-no-create-project-button-standalone-apps-only-post-2-tweets-fails-403-read-works/257250 | checked 2026-12-06]
  - The current state is unclear. The error reference does list `client-forbidden`: "App not enrolled or lacks required access". [docs | https://docs.x.com/x-api/fundamentals/response-codes-and-errors | checked 2026-12-06]
- **Media size limits follow the posting user's X Premium status, not your API plan.** [docs | https://docs.x.com/x-api/media/introduction | checked 2026-12-06]
- **Source label:** app name and website URL show on Posts the app creates. [docs | https://docs.x.com/x-api/posts/manage-tweets/integrate | checked 2026-12-06]
- **One app per use case.** "Multiple apps for same use case | Prohibited". Docs also recommend separate dev, staging and prod apps; the two rules sit side by side. [docs | https://docs.x.com/developer-guidelines ; https://docs.x.com/fundamentals/developer-apps | checked 2026-12-06]

### 7. Blockers and what to do

- There are no review rejections, because there is no review. The real blockers are below. [inferred | no review in docs]
- **Suspension of the app or the owning X account** for policy violations. The listed causes: spam, unsolicited replies, DMs or mentions, auto-likes, bulk follows, scraping or browser automation, AI training on X data, duplicate apps. [docs | https://docs.x.com/developer-guidelines | checked 2026-12-06]
  - Docs remedy: "check your email for a notice from the X platform team, and review the Developer Guidelines". No appeal form or response time is given. [docs | https://docs.x.com/fundamentals/developer-apps | checked 2026-12-06]
- **App stays suspended after the account is reinstated.** This is a recurring 2026 complaint, with "no appeal path" in the console. I saw 8+ distinct thread titles in search results, about May to Oct 2026. I could not open them (devcommunity 403 to crawlers), and no X response time could be verified. [community, 8+ titles via search index only | https://devcommunity.x.com/t/app-33310455-still-suspended-after-owning-account-was-restored-on-appeal-no-violation/274818 ; https://devcommunity.x.com/t/developer-app-remains-suspended-after-account-reinstatement/267387 ; https://devcommunity.x.com/t/appeal-for-suspended-app/277476 ; https://devcommunity.x.com/t/request-to-reactivate-suspended-account-or-transfer-1-599-45-basic-api-credits/266916 | checked 2026-12-06]
- **Credits run out (402):** top up or turn on auto-recharge at console.x.com. [docs | https://docs.x.com/x-api/fundamentals/response-codes-and-errors | checked 2026-12-06]
- **Need above the 3M Post reads/month cap, policy exceptions, or Enterprise-only endpoints:** "X does not make policy exceptions for self-serve customers". Use the Enterprise API Interest form, which asks for company details, use case and expected volume. Response time NOT FOUND. [docs | https://docs.x.com/developer-guidelines ; https://docs.x.com/forms/enterprise-api-interest | checked 2026-12-06]
- **Who to contact:** devcommunity.x.com forum and email from the platform team. No published SLA. NOT FOUND: checked https://docs.x.com/fundamentals/developer-apps , https://docs.x.com/developer-guidelines . The support page https://developer.x.com/en/support/x-api/developer-account1 failed to load (HTTP 402).

### 8. What an agent can do

- **No public API, CLI or manifest creates or configures an X developer app.**
  - I checked all 217 paths in the v2 OpenAPI spec. There is no /2/apps or client-management path.
  - It does have `GET/POST /2/account` ("Ensure Developer Account: Creates an X Developer Platform account for the authenticated user") with scope `developer.write`. Using it needs an OAuth 2.0 user token from an app that already exists. It creates only the developer account, not an app or credentials.
  - [docs | https://docs.x.com/openapi.json | checked 2026-12-06] [tested | downloaded openapi.json unauthenticated and grepped the path list]
  - The `developer.read` scope text mentions "apps, and settings", but no app endpoint is published. [docs | https://docs.x.com/openapi.json | checked 2026-12-06]
- xurl (official CLI) is for testing API calls, not for app creation. [docs | https://docs.x.com/changelog (Dec 17, 2024 entry) | checked 2026-12-06]
- **What an agent can do via API after setup:** check the credit balance (`GET /2/usage/credits`) and usage (`GET /2/usage/tweets`). [docs | https://docs.x.com/openapi.json ; https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
- Unauthenticated calls return 401 problem+json. [tested | curl https://api.x.com/2/users/by/username/xdevelopers and https://api.x.com/2/usage/credits with no token, both 401, 2026-12-06]
- **With a logged-in browser,** an agent could plausibly fill: the profile, Create App, user authentication settings, and copying credentials (steps 3-6). [inferred | these are plain console forms per docs]
- **Walls that need a human:**
  - X login. Community sources say X login uses Arkose FunCaptcha and SMS challenges. Those are captcha-bypass vendor pages, so low quality; I did not test it. [community, low quality | https://blog.omocaptcha.com/en/funcaptcha-roblox-twitter/ | checked 2026-12-06]
  - 2FA if the account has it on. [inferred]
  - Verified phone to buy credits. [docs | https://docs.x.com/developer-terms/ppu-agreement | checked 2026-12-06]
  - Payment card. [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
  - Accepting the Developer Agreement, a legal act. [docs | https://docs.x.com/x-api/getting-started/getting-access | checked 2026-12-06]
  - Possible email verification (unverified, see section 4).
- **Policy risk:** X bans "Non-API automation (scraping, browser automation)" with "permanent suspension". That rule targets X content and actions. Whether it covers an agent clicking through console.x.com is NOT FOUND. Treat it as a risk and keep a human in the loop for account-level actions. [docs | https://docs.x.com/developer-guidelines | checked 2026-12-06] [inferred | wording does not exempt the console]

### 9. Composio note

- Twitter is under **"Bring your own OAuth app"** on the managed-auth page. That section lists 548 toolkits; "Composio-managed OAuth available" lists 139. The `X MCP` toolkit (`X_MCP`) is also under Bring your own. Page shows `last_updated: null`. [docs | https://docs.composio.dev/toolkits/managed-auth.md | checked 2026-12-06]
- The toolkit page says "**Composio-managed OAuth available?** No" and "As of February 2026, Composio managed credentials for the Twitter toolkit have been removed." [docs | https://docs.composio.dev/toolkits/twitter | checked 2026-12-06]
- Composio's own-app setup:
  - Create the app in console.x.com and select a Project.
  - User authentication settings: type "Web App, Automated App or Bot". Callback `https://backend.composio.dev/api/v1/auth-apps/add` (must match `oauth_redirect_uri` exactly). Public Website URL.
  - Copy the OAuth 2.0 Client ID and Secret plus the app-only Bearer Token, all from the same app. Composio uses the Bearer Token for app-only actions such as recent search.
  - Trim scopes. Keep `offline.access` to get a refresh token.
  - [docs | https://docs.composio.dev/toolkits/twitter | checked 2026-12-06]
- Composio troubleshooting points to X billing for "Credits or usage-limit errors". "OAuth scopes don't grant API access or usage credits." [docs | https://docs.composio.dev/toolkits/twitter | checked 2026-12-06]

### 10. Not found / contradictions

- **Free tier: docs contradict each other.**
  - Developer Guidelines still say "Commercial use | Requires appropriate paid tier; free tier is non-commercial only". [docs | https://docs.x.com/developer-guidelines | checked 2026-12-06]
  - Pricing says "No subscriptions" and lists no free allowance. The changelog calls it "Legacy Free tier". [docs | https://docs.x.com/x-api/getting-started/pricing ; https://docs.x.com/changelog | checked 2026-12-06]
  - Third-party guides (OpenTweet July 2026, TwitterAPIs Nov 2026) say there is no free tier for new signups. Best reading: no free tier today, and the guidelines line is stale. [community, 2 | https://opentweet.io/how-to/get-x-api-key ; https://www.twitterapis.com/blogs/how-to-get-twitter-api-key | checked 2026-12-06]
- **OAuth 1.0a cutoff date is not in X docs.** Docs: "disabled for newly created apps", retire 2027-01-31. Community quotes the console: apps created on or after 2026-12-01.
  - One GitHub issue (postiz #2543) says retirement is 2027-01-01. That conflicts with X docs (2027-01-31). Trust the docs.
  - [docs | https://docs.x.com/fundamentals/authentication/overview | checked 2026-12-06] [community | https://github.com/gitroomhq/postiz-app/issues/2543 | checked 2026-12-06]
- **POST /2/tweets per-user rate limit: two numbers.** The rate-limits page says 100/15min per user. The manage-tweets integrate guide says "200 requests per 15 minutes" plus "300 requests per 3 hours". [docs | https://docs.x.com/x-api/fundamentals/rate-limits ; https://docs.x.com/x-api/posts/manage-tweets/integrate | checked 2026-12-06]
- **Stale media text.** The same integrate guide says "Currently, isn't a way to fully upload media using v2". The media docs describe v2 upload with `media.write`. Trust the media docs. [docs | https://docs.x.com/x-api/posts/manage-tweets/integrate ; https://docs.x.com/x-api/media/upload-media | checked 2026-12-06]
- **Projects: docs require one; community reports none exist on pay-per-use consoles.** See section 6. Unresolved.
- **OAuth 2.0 rate-limit paragraph is stale.** The authorization-code page says OAuth 2.0 lookups get "900 requests per 15 minutes" per App. The rate-limits table shows /2/tweets/:id at 450 per app and 900 per user. [docs | https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code ; https://docs.x.com/x-api/fundamentals/rate-limits | checked 2026-12-06]
- **Legacy Basic/Pro retirement dates (2026-06-01, 2026-09-01)** come from one vendor blog. They are not in the docs changelog. Unconfirmed by a primary source I could load.
- **Read cap:** an early-2026 third-party source said 2M Post reads/month. Docs today say 3M. Trust docs. [community | WebSearch summary of third-party pricing blogs | checked 2026-12-06] [docs | https://docs.x.com/x-api/getting-started/pricing | checked 2026-12-06]
- **NOT FOUND:**
  - Any official time-to-approval. None exists because there is no review.
  - Use-case minimum length.
  - Privacy policy or ToS URL requirement.
  - Appeal form and response time for suspended apps.
  - Enterprise sales timeline and price.
  - Public Utility decision time.
  - Whether the console itself shows a CAPTCHA.
  - Checked: https://docs.x.com/x-api/getting-started/getting-access , https://docs.x.com/fundamentals/developer-apps , https://docs.x.com/fundamentals/developer-portal , https://docs.x.com/developer-guidelines , https://docs.x.com/exhibit , https://docs.x.com/forms/enterprise-api-interest
- No last-updated dates are shown on the docs.x.com pages I fetched. The changelog's newest entry is Dec 4, 2026.

### Schema feedback

- "Clock 2 = approval wait" does not fit X. There is no approval. The real gate is **billing**: card, verified phone, prepaid credits. Add a field "Paid before first call? (yes/no, minimum spend)".
- "Difficulty" needs a cost axis. X is `self-serve` for access but metered for every call, with per-action prices (a Post with a URL costs $0.20). Suggest adding "pricing model: free / free-with-caps / metered / subscription / enterprise".
- Add "capability gated by tier, not by scope". On X, follows, likes, quote-posts, blocks and non-summoned replies are blocked for self-serve no matter which scopes the user grants.
- Add "auth method deprecations". OAuth 1.0a cutoffs decide whether existing tools or tutorials work at all.
- Add "account-standing risk": suspension and appeal is the main production blocker here, not review rejection.
- The `agent` vs `you` actor split needs a third value: "agent technically could, but provider policy may forbid browser automation".

### URLs fetched successfully (X)

- https://docs.x.com/x-api/getting-started/about-x-api (.md)
- https://docs.x.com/x-api/getting-started/pricing (.md)
- https://docs.x.com/x-api/getting-started/getting-access (.md)
- https://docs.x.com/x-api/getting-started/free-credits (.md)
- https://docs.x.com/make-your-first-request (.md)
- https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code (.md) (redirected from /resources/...)
- https://docs.x.com/fundamentals/authentication/oauth-2-0/overview (.md) (redirected from /resources/...)
- https://docs.x.com/fundamentals/authentication/overview (.md)
- https://docs.x.com/fundamentals/developer-apps (.md)
- https://docs.x.com/fundamentals/developer-portal (.md)
- https://docs.x.com/x-api/fundamentals/rate-limits (.md)
- https://docs.x.com/x-api/fundamentals/response-codes-and-errors (.md)
- https://docs.x.com/x-api/media/introduction (.md)
- https://docs.x.com/x-api/media/upload-media (.md)
- https://docs.x.com/x-api/users/block-user (.md)
- https://docs.x.com/developer-guidelines (.md)
- https://docs.x.com/changelog (.md)
- https://docs.x.com/forms/enterprise-api-interest (.md)
- https://docs.x.com/llms.txt , https://docs.x.com/x-api/llms.txt , https://docs.x.com/llms-full.txt (used for: developer-terms/ppu-agreement, oauth-1-0a-token-exchange, posts/manage-tweets/integrate, exhibit)
- https://docs.x.com/openapi.json
- https://docs.x.com/tools/mcp (.md)
- https://docs.composio.dev/toolkits/managed-auth.md
- https://docs.composio.dev/toolkits/twitter (.md)
- https://api.github.com/repos/gitroomhq/postiz-app/issues/2543 , /2525 ; https://api.github.com/repos/getopenpost/openpost/issues/572
- https://gigazine.net/gsc_news/en/20260422-x-api-link-price-up/
- https://www.twitterapis.com/blogs/how-to-get-twitter-api-key
- https://www.twitterapis.com/blogs/x-api-pricing-change-2026
- https://opentweet.io/how-to/get-x-api-key
- https://www.medianama.com/2026/02/223-x-developer-api-pricing-pay-per-use-model/
- https://onlysocial.io/twitter-developer-account/ (loaded, but no usable content extracted)
- https://console.x.com/ (200, JS app, no content)
- https://developer.x.com/ (200, JS shell, no pricing text)
- Unauthenticated tests: https://api.x.com/2/users/by/username/xdevelopers (401), https://api.x.com/2/usage/credits (401)

### URLs that failed to load (X)

- https://developer.x.com/en/portal/products: 301 redirect to x.com/login (needs login)
- https://docs.x.com/resources/fundamentals/authentication/guides/callback-urls.md: 404
- https://devcommunity.x.com/t/... (all topics, .json and WebFetch): 403 "Crawler is not allowed". Forum thread titles were seen only through WebSearch results. I did not try to get around the block.
- https://developer.x.com/en/support/x-api/developer-account1: WebFetch HTTP 402


---

## Comparison across apps

| App | Difficulty | Clock 1: first test connection | Clock 2: production (official vs reported) | Cost | What triggers review |
|---|---|---|---|---|---|
| Gmail (Composio default scopes) | heavy review | 15-60 min (inferred) | Official: brand check 2-3 business days + restricted review "6 weeks", "not guaranteed". Reported 2024-2026: 2 to 4 months. **They disagree.** | No Google fee. CASA lab yearly: AL1 about $675-$855 at TAC (vendor price, not re-confirmed), AL2 about $3.6k-$5.4k | Any sensitive or restricted scope on an External app; a logo upload triggers the brand check |
| Gmail (`gmail.send` only) | review for public use | 15-60 min | Official "10 business days" / "up to 10 days"; reported about 1-3 weeks (inferred) | None found | Sensitive scope |
| Google Drive (`drive`, Composio default) | heavy review | 15-60 min | Same as Gmail restricted | Same as Gmail restricted | Restricted Drive scopes |
| Google Drive (`drive.file` only) | review for public use (brand check only) | 15-60 min | Automated "a few minutes", manual "2-3 business days" | None | External production with name/logo; needs a verified domain, homepage and privacy policy |
| Facebook Login (`public_profile`, `email`) | review for public use (Business Verification, no App Review) | under 1 h, if phone/SMS verification works | Business Verification time NOT FOUND on a Meta page. Days to about 2 weeks (inferred) | None found | Advanced Access needs Business Verification; Live mode |
| Facebook Login (other permissions) | heavy review | under 1 h | Official: "less than one week", "often 2-3 days" per round. Reported 2026: "within 20 days" on the dashboard, 8-22 days per round, 1-3 months with rejections. **They disagree.** | None found | Each permission beyond public_profile/email needs App Review with a screencast |
| Instagram (Unified Login for new apps) | heavy review | 1-2 h, plus a professional IG account and a business portfolio | About 3 weeks to 3 months (2026 reports); official "less than one week" per round | None found | Every instagram_* permission for accounts without a role on the app |
| LinkedIn (OpenID Connect + Share) | self-serve | 15 min to a few hours (needs a Company Page) | Same as Clock 1; no review or cap found | None found | Nothing for open permissions |
| LinkedIn (Community Management / Ads / Lead Sync) | partner/gated (business vetting, then a tier upgrade with screencast) | Needs Development-tier approval first: weeks or more | No official time, except Ads Standard tier "up to 30 business days". Reported: 2 weeks to no answer after 3+ months | None found (ad spend for Ads) | Any Page, ads or lead permission; SNAP, Talent and Compliance are closed or partner-only |
| X | self-serve (no review), paid | 15-60 min (2 vendor reports + inference) | Same as Clock 1; no review, no user cap | Pay-per-use prepaid credits: post read $0.005, post create $0.015, post with URL $0.20; cap of 3M post reads a month; Enterprise price not public | No review. Enterprise and "Public Utility" free access are case by case |

## 5 most surprising findings
1. **X has no free tier and no review.** Since 2026-02-06 the X API is pay-per-use from prepaid credits, and new apps cannot enable OAuth 1.0a (retired for everyone on 2027-01-31). The brief's "what the free tier allows" no longer applies. The hard parts are a payment card and a verified phone. ([docs.x.com pricing](https://docs.x.com/x-api/getting-started/pricing), [getting-access](https://docs.x.com/x-api/getting-started/getting-access))
2. **New Meta apps cannot use Instagram Login (late Oct 2026).** They get Unified Login, which needs a business portfolio and uses graph.facebook.com and system-user tokens. Composio's Instagram page still names Instagram Login scopes, so a dev following it with a fresh app may hit a wall. I could not confirm how Composio's toolkit behaves. ([migration guide](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md))
3. **Google is moving AI agents to MCP.** From 2027-02-01, "external AI agents" calling Workspace REST APIs directly are held to Standard Tier quotas. The Workspace AI Tools Addendum (2026-11-24) also says agent tools "must use a Google MCP" and bars storing "Google Technical Information" for more than 30 days. This could matter more to Composio than verification does. ([quota-pricing](https://developers.google.com/workspace/guides/quota-pricing), [AI tools addendum](https://workspace.google.com/terms/ai-tools/))
4. **Google's 100-user cap for unverified apps is for the project's whole life.** It "cannot be reset or changed". Using it as a soft launch burns it. Google also added a "Personal mode" (creator's own account only, no 7-day expiry, no warning screen), which is the fastest Clock 1. ([support 15549945](https://support.google.com/cloud/answer/15549945), [support 13463817](https://support.google.com/cloud/answer/13463817))
5. **A LinkedIn rejection burns the app, and Community Management must be the only product on its app.** A dev who wants both sign-in and Page posting needs two client IDs. After a rejection they must create a new app and start over. ([CM app review](https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review), [partner support guide](https://learn.microsoft.com/en-us/linkedin/shared/linkedin-api-partner-support-guide))

Runner-up: none of the four providers lets you create an OAuth app by API. Google shut down its only one (IAP OAuth Admin API) on 2026-03-19. So "an agent creates the app" means browser automation in the user's signed-in session, and X's rules ban browser automation outright.

## Re-check list (re-fetched by me, the worker, on 2026-12-06)
| # | URL | Claim checked | Result |
|---|---|---|---|
| 1 | https://docs.composio.dev/toolkits/managed-auth.md | Gmail, Drive, Facebook, Instagram, LinkedIn managed; Twitter and X MCP bring-your-own; 139 / 548 | Confirmed |
| 2 | https://developers.google.com/identity/protocols/oauth2 | Testing mode refresh token "expiring in 7 days" unless only name/email/profile; 100 refresh tokens per account per client | Confirmed |
| 3 | https://support.google.com/cloud/answer/13463817 | "2-3 Business days" / "10 Business days" / "6 weeks", "not guaranteed"; "Google does not charge the developer any fees for security assessment"; cap is for the whole lifetime | Confirmed |
| 4 | https://support.google.com/cloud/answer/15549945 | Personal mode; 100 test users; 7-day expiry; 100-new-user lifetime cap, "cannot be reset" | Confirmed |
| 5 | https://support.google.com/cloud/answer/7454865 | Unverified-app screen; "100 new users in total" | Confirmed. The page does not mention Testing mode. |
| 6 | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification | "several weeks"; reassessment "at least every 12 months" after LOA | Confirmed |
| 7 | https://developers.google.com/workspace/guides/quota-pricing | "must use MCP or gwscli"; Standard Tier for external agents from 2027-02-01 | Confirmed |
| 8 | https://docs.cloud.google.com/iap/docs/programmatic-oauth-clients | IAP OAuth Admin API "shut down on March 19, 2026" | Confirmed |
| 9 | https://support.google.com/cloud/answer/13464321 | Demo video "Must show the end-to-end flow ... including the OAuth grant process" | Confirmed |
| 10 | https://casa.tacsecurity.com/ | CASA prices $675 / $855 / AL2 $4,500 | **Failed**: the page now returns a Cloudflare challenge. Downgraded from "tested" to "community (vendor, not re-confirmed)". Search snippets support $675 and $855; AL2 sources disagree ($3.6k to $5.4k). |
| 11 | https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide.md | "Newly created apps can't set up the Instagram API with Instagram Login"; "There is no end date yet" | Confirmed |
| 12 | https://developers.facebook.com/docs/resp-plat-initiatives/app-review/introduction | "less than one week" | Confirmed. Added the missing "often takes only 2–3 days". |
| 13 | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md | "receive a decision ... within a week"; one successful API call per permission within 30 days before requesting Advanced Access | Confirmed |
| 14 | https://developers.facebook.com/docs/graph-api/overview/access-levels | Business Verification "is required to get Advanced Access"; Standard Access only for people with a role on the app | Confirmed |
| 15 | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access | Open permissions are profile, email and w_member_social; the rest need approval (ms.date 2025-06-24, updated_at 2026-06-03) | Confirmed |
| 16 | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review | Legal organisations only; business email; Page super-admin verification; rejection means "create a new app"; screencast for the Standard tier | Confirmed |
| 17 | https://docs.x.com/x-api/getting-started/pricing | "pay-per-usage pricing with no subscriptions"; $0.005 / $0.010 / $0.015 / $0.200; 3M post reads cap | Confirmed |
| 18 | https://docs.x.com/x-api/getting-started/getting-access | "OAuth 1.0a is disabled for newly created apps", retire 2027-01-31 | Confirmed. This page does not mention phone or payment; those come from the PPU agreement and pricing pages, which I did not re-check. |

Not re-checked by me, and still resting on sub-agent reading: community timing reports, the X changelog dates, the Meta "within 20 days" dashboard text (vendor blogs only), and LinkedIn's "only product" rule from the partner support guide (the CM review page I re-read does not state it).
