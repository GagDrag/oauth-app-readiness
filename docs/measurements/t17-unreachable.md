# T17 follow-up: why the verifier said "could not re-check"

_Measured 2026-12-07 from Node on Windows (the machine that ran the batch), with the verifier's own fetch code and quote check, no model calls. Command: `npx tsx scripts/fetch-check.ts data/batch/guides --unreachable`._

In the batch of 87 drafts the verifier marked 320 claims "unreachable" (could not re-check). They cite 361 sources on 154 URLs. A claim is marked unreachable when its page was fetched again and either did not load or did not hold the quote. Most of these pages load: the quote check missed.

## Causes

| Cause | URLs | Claims | Fixed |
|---|---|---|---|
| Page loads; the quote is a search-result snippet stitched from several passages (Markdown blocks, "..." cuts with the word at each cut chopped), so no single stretch of the page holds it | 82 | 150 | yes |
| Page loads; the quote is not on the live page | 28 | 64 | no |
| Host refuses a plain fetch (403 from Discord's and other Zendesk help centres, Medium, Canva, Snowflake, Reddit help and others; 503 from TikTok; 402) | 21 | 53 | no, by rule |
| Needs JavaScript: 200 with under 200 characters of text (Intuit, Salesforce help, ServiceNow docs, Eventbrite, Dropbox and Smartsheet community) | 11 | 31 | no |
| Page gone (404) | 5 | 9 | no |
| TLS: incomplete certificate chain (a Salesforce PDF, which the verifier would also refuse as a PDF) | 1 | 6 | no |
| More than 2 redirects (dropboxforum to community.dropbox, 3 hops) | 1 | 2 | yes |
| Cited over http (the verifier fetched https only and skipped it) | 1 | 2 | yes |
| More than 2 redirects, still not readable after them | 1 | 1 | no |
| Timeout, host down | 1 | 1 | no |
| DNS, host gone | 1 | 1 | no |
| **Total** | **154** | **320** | **154 checkable** |

A claim is counted once, under the cause of the source that now matches, else of its first source. One more URL (Miro) timed out at 8 s in the batch and loads in under 1 s now; its claim falls under "quote not on the live page". Size caps, content types and charsets caused none of the 320, apart from the PDF.

"Quote not on the live page", by source (66): translated or other-locale pages (a Google Translate proxy of Granola's docs, Stripe pages with `?locale=it-IT`) 16; pages whose body is mostly rendered by JavaScript but pass the 200-character floor (support.google.com, docs.ramp.com, Gusto) 15; pages longer than the 300,000-character cut 2 (lifted by `--all`); the rest, about 33, reworded since the search index read them (Box, Microsoft Learn, mentio.dev, singhamandeep.com) or quoted with a sentence left out and no "...".

## What changed

- The quote check (`findQuote` in `agent/verify.ts`): when the whole quote is not on the page, a quote with several pieces (split at line breaks and "...", the cut word dropped) is found when every piece of 4 words or more is on the page, each exact or 90% fuzzy. The model gets an excerpt around each piece. A quote found whole is matched as before.
- Up to 4 redirects per URL (was 2); the 20-request cap per run is unchanged.
- A source cited over http is fetched over https.
- The page is decoded in the charset its content-type names (UTF-8 when none or unknown).
- Not changed: the User-Agent (`oauth-app-readiness-verifier/1.0`, already ours), the 8 s timeout, the 2 MB and 300,000-character caps, and no browser imitation. A host that refuses us stays "could not re-check": 53 claims, plus 31 on pages that need JavaScript.

On the 13 hand-checked guides (1,175 sources, 280 URLs) the same check with the old and new code: no page that loaded stopped loading, and 46 more quotes are found (994 to 1,040). The few URLs that differed between the two runs loaded the same in both versions when fetched again; they were network noise.
