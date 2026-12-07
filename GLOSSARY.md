# OAuth app readiness guides

Guides that tell an agent builder how hard and how slow it is to get an OAuth app working and approved at a provider, which steps an agent can do, and how well each statement is supported.

## Language

### Provider side

**Provider**:
The company whose API the user's account lives in (Google, Slack, HubSpot).
_Avoid_: App (ambiguous), vendor, service

**OAuth app**:
A registration at a provider, owned by one developer or company, that holds a client ID and secret, redirect URIs, scopes, and the name and logo users see on the consent screen.
_Avoid_: Integration, client, app (alone), toolkit

**Scope**:
A named permission an OAuth app asks the user to grant. Providers sort scopes into tiers, and the tier decides how much review the OAuth app needs.
_Avoid_: Permission (except where the provider's own word, as at Meta)

**Review**:
Any provider process where a human or an automated check at the provider must approve an OAuth app before more users can connect. Covers what providers call verification, app review, and security assessment.
_Avoid_: Approval (as a noun for the process), audit

**Verification**:
Google's word for its review of an OAuth app's brand and scopes. Use only when speaking about Google, or about identity checks such as business verification.
_Avoid_: Using it as the general word for review

**Listing**:
Publishing an OAuth app in a provider's marketplace or app directory. Often optional, and separate from being allowed to connect users.
_Avoid_: Publishing, distribution (unless quoting the provider)

### Composio side

**Toolkit**:
Composio's package for one provider: its tools, triggers and supported auth methods.
_Avoid_: App, integration

**Managed app**:
An OAuth app that Composio registered at a provider and shares across all Composio customers who do not bring their own. It is usually, but not always, through the provider's review.
_Avoid_: Default app, Composio app, managed auth (that is the feature, not the thing)

**Own OAuth app**:
An OAuth app the developer registers at the provider under their own name and plugs into Composio.
_Avoid_: Custom app, white-label app, BYO app

**Auth config**:
A Composio object that says how one toolkit authenticates: method, scopes, and whose OAuth app (managed or own). Identified by an `ac_...` ID.
_Avoid_: Integration, auth setup

**Connected account**:
One end user's authorised link to one provider, stored by Composio under that user's ID and tied to one auth config.
_Avoid_: Connection (loosely), token, login

**Bring-your-own toolkit**:
A toolkit that supports OAuth but has no managed app, so the developer needs their own OAuth app from the first connection.
_Avoid_: Unsupported, BYO (in user-facing text)

### This product

**Guide**:
One page for one provider, in a fixed shape, about getting your own OAuth app set up and through review.
_Avoid_: Article, doc, report

**Test connection**:
The first successful connected account on your own OAuth app, using an account you control.
_Avoid_: Hello world, sandbox run

**Production gate**:
Whatever the provider requires before users outside your own account or organisation can connect to your OAuth app. Listing is not part of it unless the provider makes it so.
_Avoid_: Approval, launch, go-live

**Stage**:
One of three levels of who may connect to your OAuth app: your own account, limited outside use (capped, warned or throttled), unlimited use.
_Avoid_: Phase, tier (tier is for scopes), environment

**Track**:
One path through a provider for a given scope tier or app type, with its own difficulty and stages (Gmail send-only against Gmail restricted; GitHub OAuth App against GitHub App).
_Avoid_: Variant, option, tier

**Traction gate**:
A minimum number of real installs or customers a provider demands before it will even accept a review submission.
_Avoid_: Install requirement, prerequisite (alone)

**Customer-side approval**:
A permission an admin in the end user's own organisation must grant before that user can connect, whatever the provider has approved.
_Avoid_: Org approval, admin consent (unless quoting the provider)

**No-app toolkit**:
A toolkit that authenticates by dynamic client registration, so no one registers an OAuth app for it.
_Avoid_: DCR (in user-facing text), bring-your-own (it is listed there but needs no app)

**Step actor**:
Who performs a step in a guide: Agent can do, You must do, or Wait.
_Avoid_: Owner, role

**Evidence level**:
How a claim in a guide is supported: Tested by us, Docs say, Community reports, or Unverified.
_Avoid_: Confidence, score

**Guide badge**:
Says who stands behind a guide as a whole: Hand-checked (a person-directed pass against sources or a setup attempt) or Agent draft (written and verified by the live agent only, in the batch or on demand). The badge text is the term itself, with "not hand-checked" added to Agent draft: "Hand-checked" and "Agent draft, not hand-checked". In code the two values are `hand_checked` and `agent_generated`; the code name is not shown to users.
_Avoid_: Tier, quality label

**Agent draft**:
A guide with the Agent draft badge: the live agent wrote it, the verifier re-checked the claims it could, and no person checked it against the sources. Shown as "Agent draft, not hand-checked" (ADR 0012).
_Avoid_: Agent-generated guide (in user-facing text), generated guide, unverified guide (Unverified is an evidence level)

**Verified share**:
How many of a guide's claims the verifier confirmed against the cited source, shown as "N of M".
_Avoid_: Confidence, accuracy score, percentage without the counts

**Verifier**:
The second agent pass that re-fetches each cited page and checks that it supports the claim. It can only downgrade an evidence level. "Could not re-check" (verify value `unreachable`): the page did not load, or it no longer shows the quote; the level stays as it was.
_Avoid_: Fact-checker, reviewer (collides with provider review)

**Card sentence**:
A short cut of a stage's time claim that the verdict card shows in place of the full text: at most 80 characters, every word taken from the claim in the same order, and no guarded word (a number, a negation, a limit such as "only" or "up to", a condition such as "if") cut out of its phrase. `isCut` checks word order and guarded words, not meaning, so a reviewer reads each card sentence against its claim. Only hand-checked guides carry one; it is not a claim of its own, so the claim's level and verify result stand for it. In code: `card` on a stage's `time`.
_Avoid_: Summary, short claim, teaser

**Agent brief**:
A copyable prompt built from a guide's steps that tells an agent which steps to do and where to stop for the human.
_Avoid_: Prompt pack, script

**Field note**:
A dated record of something we saw while actually attempting a setup step at a provider.
_Avoid_: Log, observation
