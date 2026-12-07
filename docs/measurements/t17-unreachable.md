# T17 follow-up: why the verifier said "could not re-check"

_Measured 2026-12-07 from Node on Windows (the machine that ran the batch), with the verifier's own fetch code and quote check, no model calls. Diagnosis: `npx tsx scripts/fetch-check.ts data/batch/guides --unreachable`. Numbers below are after the review of pull request #46 (matched passages only, the two-thirds and page-order rule, redirects kept to the cited site or the guide's official domains); two runs gave the same counts._

In the batch of 87 drafts the verifier marked 320 claims "unreachable" (shown as "could not re-check"). They cite 361 sources on 154 URLs. A claim is marked unreachable when its page was fetched again and either did not load or did not show the quote. Most of these pages load: the quote check missed.

## Causes

| Cause | URLs | Claims | Fixed |
|---|---|---|---|
| Page loads; the quote is a search-result snippet stitched from several passages (Markdown blocks, "..." cuts with the word at each cut chopped), so no single stretch of the page holds it | 73 | 139 | yes |
| Page loads; the quote is not on the live page, or its found passages are out of order or hold under two thirds of its words | 37 | 74 | no |
| Host refuses a plain fetch (403 from Discord's and other Zendesk help centres, Medium, Canva, Snowflake, Reddit help and others; 503 from TikTok; 402) | 21 | 53 | no, by rule |
| Needs JavaScript: 200 with under 200 characters of text (Intuit, Salesforce help, ServiceNow docs, Eventbrite, Dropbox and Smartsheet community) | 11 | 31 | no |
| Page gone (404) | 5 | 9 | no |
| TLS: incomplete certificate chain (a Salesforce PDF, which the verifier would also refuse as a PDF) | 1 | 6 | no |
| More than 2 redirects, within the same site | 1 | 2 | yes |
| Cited over http (the verifier fetched https only and skipped it) | 1 | 2 | yes |
| Timed out in the batch, loads now (Miro) | 1 | 1 | (transient) |
| Redirected to another site (dropboxforum.com to dropbox.com), not followed | 1 | 1 | no, by rule |
| Timeout, host down | 1 | 1 | no |
| DNS, host gone | 1 | 1 | no |
| **Total** | **154** | **320** | **144 checkable** |

A claim is counted once, under the cause of the source that now matches, else of its first source. Size caps, content types and charsets caused none of the 320, apart from the PDF. "Checkable" means the quote is found and the claim goes to the model, which may confirm or downgrade it: all 28 Vercel claims cite one generic quote, so most of those will likely be downgraded, not confirmed.

"Quote not on the live page" includes translated or other-locale pages (a Google Translate proxy of Granola's docs, Stripe pages with `?locale=it-IT`), pages whose body is mostly rendered by JavaScript but pass the 200-character floor (support.google.com, docs.ramp.com, Gusto), two pages longer than the 300,000-character cut (lifted by `--all`), pages reworded since the search index read them (Box, Microsoft Learn, mentio.dev, singhamandeep.com), and quotes with a sentence left out and no "...".

## Re-verify (2026-12-07)

The 320 claims were re-checked with this code (`verify-guide.ts --unreachable --all --write` on the 71 drafts that had any): **92 confirmed, 50 downgraded, 2 disputed, 176 still "could not re-check"**, for 0.065 USD. The library went from 1,345 to 1,437 confirmed of 2,218, median share 65.4% to 70.4%, drafts under half from 20 to 16. Vercel's 28 were all downgraded. Details: docs/measurements/t17.md.

## What changed

- The quote check (`findQuote` in `agent/verify.ts`): when the whole quote is not on the page, it is split into pieces at line breaks and "..." (the word cut at each "..." dropped). It is found when every piece of 4 words or more is on the page (exact or 90% fuzzy), in page order, and those pieces hold at least two thirds of the quote's words. Pieces under 4 words are not checked. The model gets only the pieces that were found, each with the page text around it, and the prompt says that excerpts of one source may be separate passages, not to be joined into a fact no single excerpt states. A quote found whole is matched as before.
- Up to 4 redirects per URL (was 2), each only within the cited site (registrable domain, by shape) or to one of the guide's official domains; the 20-request cap per run is unchanged.
- A source cited over http is fetched over https.
- The page is decoded in the charset its content-type names (UTF-8 when none or unknown).
- Not changed: the User-Agent (`oauth-app-readiness-verifier/1.0`, already ours), the 8 s timeout, the 2 MB and 300,000-character caps, and no browser imitation. A host that refuses us stays "could not re-check": 53 claims, plus 31 on pages that need JavaScript.

## Hand-checked guides

`scripts/fetch-check.ts data/guides` with main's `verify.ts` and with this branch's, back to back, twice (280 URLs, 1,174 quotes):

| Run | URLs read | Quotes found |
|---|---|---|
| main, 1 | 253 | 1,086 |
| this branch, 1 | 253 | 1,087 |
| main, 2 | 253 | 1,086 |
| this branch, 2 | 252 | 1,085 |

No gain from piece matching on these guides (their quotes have no line breaks and few "..."). Two URLs differ: community.hubspot.com answered 403 or 200 from run to run (network noise, 2 quotes), and `github.blog/changelog/2026-12-04-require-expiring-user-tokens-...` redirects to `blog.github.com`, another site, which the redirect rule no longer follows (1 quote in the GitHub guide, whose `official_domains` is empty). An earlier figure in this file, 994 to 1,040, counted rows differently and compared runs made at different times; it was network noise.
