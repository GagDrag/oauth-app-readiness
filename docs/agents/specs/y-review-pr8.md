# Review pull request #8

You are a code reviewer for the repo GagDrag/oauth-app-readiness. You are in the worktree of the branch t06-verifier-api. Review pull request #8: tickets T06 (the verifier) and T07 (the generate API with its abuse safety). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is the T06 and T07 tickets in docs/tickets/ and docs/spec.md (sections 4, 6, 7, 12, 15). The standards side is the "Ground rules" block of the tickets, GLOSSARY.md and docs/adr/ (0004 evidence levels: the verifier can only downgrade; 0007 spend limits). The PR body lists 11 differences from the spec: give a verdict on each (accept, or change back).

Do these yourself as well:
- git fetch, then read the diff with git diff origin/main...HEAD.
- Run npm ci if node_modules is missing, then npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh, and paste the summaries.
- Check that the tests the tickets list as "write first" exist and would really fail if the rule they cover were broken (pick three and reason it through, or break the rule locally and restore it).
- This is a public endpoint that spends the owner's money on every call. Attack it:
  - Turnstile: can a request reach the paid run without a valid token (missing secret, empty token, a token for another action or host, a replayed token, siteverify erroring or timing out)? It must fail closed. The UI sends the action name "generate".
  - Rate limit (10 new guides per IP per day) and daily spend cap: races between parallel requests (two requests both pass the check before either writes), a spoofed IP header (only CF-Connecting-IP may be trusted), the day boundary, and a run that fails or is abandoned: is its cost still charged? Is 0.60 USD reserved before the run starts and settled after? Can the reservation leak for ever if the Worker dies mid-run?
  - Cache and the 409 path: can one user make the site generate the same app many times in parallel, or poison the cache for a slug (a query that normalises to "github" but researches something else, a hostile URL as the query)? Can a failed or half-written guide be saved or served? Can an agent-generated guide ever overwrite a hand_checked one?
  - Input: length, control characters, URLs. Anything from the query that reaches SQL (must be bound parameters), a log line, or the model prompt.
  - SSRF in the verifier: it fetches URLs that came out of a model which read hostile pages. Check scheme, redirects, private and metadata addresses, response size and time limits, content types, and that nothing fetched is ever rendered or executed.
  - Prompt injection into the verifier model: the fetched page is untrusted. The verifier may only confirm, downgrade or dispute; check in code, not only in the prompt, that it can never raise a level, never produce "tested", never change claim text or sources, and that a malformed or refused answer leaves the claim not confirmed.
  - Errors: exactly one error event per failed run, no stack traces or secrets in responses, and the runs row always ends in a final state.
- Worker limits: the Free plan allows 10 ms of CPU per request and 50 subrequests. Count the subrequests of one run in the worst case (model calls, D1 statements, verifier fetches, siteverify) and say what happens at the limit. Flag any CPU-heavy work (large JSON parsing, quote search over whole pages).
- Verifier judgment, the product is graded on this:
  - On the GitHub guide the verifier gave 13 confirmed, 7 downgraded and 8 "unreachable", where the 8 were simply past the 10-fetch cap. The master's leaning: a claim that was never checked stays pending (shown as "Not checked"); "unreachable" is only for a page we tried and could not read. Check what the code does and name the fix.
  - "Partial means downgrade" (the quote is on the page but the claim says more): the builder asks whether this strict rule is right for hand-checked guides. Read the 7 downgraded cases if the PR lists them and say whether the rule is right, too strict or too loose, with one example each way.
  - How is "the quote is on the page" decided (normalising whitespace, quotes, markdown, pages rendered by JavaScript, pages that block bots)? A page that needs JavaScript must not count against the claim.
- Contracts with other lanes: verifyGuide resolves to { guide, cost_usd }; the done event's verified share is verifiedShare(guide) from shared/guide.ts; a verify event is sent for every claim; the index query for GET /api/guides matches verifiedShare. PR #4 (origin/t04-agent, not merged yet) makes runGuide throw a RunError with cost_usd and a retryable flag and adds a restart event: say what breaks or must change here when it merges.
- Cost accounting against agent/config.ts prices.
- Check every Claude API parameter and model id against the claude-api skill (load it). Check Turnstile siteverify use against Cloudflare's docs. Say what you could not confirm.
- Look for: secrets or keys in any file or fixture; abstractions, options or files the tickets did not ask for; user-facing messages that are not plain and short.
- Do not make real API calls: the tests are offline.

Rules: read-only. Do not edit, commit, push, merge, deploy or run any remote command. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. If you use sub-agents, tell each one never to run any orca orchestration command; only you report.

Deliver: post your findings as one comment on the pull request (gh pr comment 8 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, or nit), file and line, what is wrong, a concrete failure it causes, and the smallest fix. End with a clear recommendation: merge, merge after the listed fixes, or do not merge. Keep it short: no praise, no summary of what the code does.
