# A guide shows three stages, and the schema gained fields the first draft lacked

Research on 13 providers showed the two-clock model was too thin. Between "my own account works" and "anyone can connect" most providers have a middle stage: outside users may connect, but capped, warned or rate-limited (HubSpot 25 installs, Zoom beta links, Google's 100 users, Slack's history limits). A guide therefore shows three stages: own account, limited outside use, unlimited use. Clock 1 ends at the first; clock 2 still ends at the production gate (ADR 0002), which opens the third. Listing stays a separate line.

The schema also gained: a traction prerequisite before review (Slack 10 installs, HubSpot 3 accounts, Xero 10 customers), customer-side admin approval (GitHub organisations, Linear), penalties for staying unapproved, dated upcoming changes, a verdict per scope tier where tiers differ (Gmail send-only against restricted), and a Composio section that states the managed app's real status and whether your own app would be better or worse.

## Consequences

Guides tell developers to use the default redirect URI from the auth fields on Composio's toolkit page and to confirm the auth config form shows the same one, because Composio's own pages disagree (v1 and v3 both appear), and they flag providers that demand a redirect domain you own (Google verification, Zoom).
