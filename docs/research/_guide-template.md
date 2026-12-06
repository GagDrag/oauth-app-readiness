# Draft guide shape (research workers fill this per app)

This is a DRAFT of the guide schema. Fill every section. If you cannot find something, write
`NOT FOUND: checked <url>, <url>` and never guess. If the shape does not fit an app, say so under "Schema feedback": that is useful.

Every factual claim carries an evidence tag at the end of the line:

`[level | url | checked 2026-12-06]`

Levels:
- **docs**: an official provider page says so (link the exact page, quote the key phrase if short).
- **community**: forum, GitHub issue, Reddit, blog, Stack Overflow. Say how many independent reports.
- **inferred**: your reasoning from other facts. Say from what.
- **tested**: only if you ran something yourself without logging in (for example an unauthenticated API call). Say what you ran.

## <App name>

### 1. Verdict
- Difficulty: one of `self-serve` | `review for public use` | `heavy review` | `partner/gated`, plus one sentence why.
- Clock 1, time to a first test connection (your own account): range.
- Clock 2, time to production (any user can connect): range, and what drives the spread.
- Cost: fees, paid assessments, required paid plans. "None found" needs a source too.

### 2. Who can use it before approval
User caps, "own workspace only", test-user lists, warning screens, token lifetime in testing mode.

### 3. The path
Ordered steps. Each: what to do | actor (`agent` = an agent with a logged-in browser or an API could do it, `you` = needs a human or company asset, `wait` = provider's turn) | time | link.

### 4. Requirements checklist
For each say required / not required / depends: legal entity or business verification, verified domain, privacy policy, terms of service, logo, demo video, reviewer test account, security assessment, anything else.

### 5. Scopes and what triggers review
Which scopes or permissions are free, and which trigger review or a stricter tier.

### 6. Gotchas
Redirect URI matching rules, token expiry and refresh quirks, sandbox vs production, rate limits tied to the app, anything that surprises people.

### 7. Blockers and what to do
Common rejection reasons, how to appeal, who to contact, typical response time.

### 8. What an agent can do
Is there an API, CLI or manifest for creating or configuring the app (so no browser clicking is needed)? What walls stop automation: CAPTCHA, 2FA, payment, identity documents, email confirmation?

### 9. Composio note
Is it under "Composio-managed OAuth available" or "Bring your own OAuth app" on https://docs.composio.dev/toolkits/managed-auth.md ? Anything on the toolkit's Composio page about own-app setup.

### 10. Not found / contradictions
What you could not find, and where sources disagree (docs vs community).

### Schema feedback
What this shape missed or forced awkwardly for this app.
