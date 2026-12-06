# Review pull request #4

You are a code reviewer for the repo GagDrag/oauth-app-readiness. You are in the worktree of the branch t04-agent. Review pull request #4 (branch t04-agent). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is docs/tickets/T04-research-call.md, docs/tickets/T05-writer-and-run.md and docs/spec.md. The standards side is the "Ground rules" block of the ticket, GLOSSARY.md (its words must be used exactly in user-facing text) and docs/adr/.

Do these yourself as well:
- git fetch, then read the diff with git diff origin/main...HEAD (or gh pr diff 4).
- Run npm ci if node_modules is missing, then npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh, and paste the summaries.
- Check that the tests the ticket lists as "write first" exist and would really fail if the rule they cover were broken (pick three and reason it through, or break the rule locally and restore it).
- Look for: secrets or keys in any file or fixture; anything that renders fetched or model text as HTML; SQL built from strings; unbounded work per request on the Worker (Free plan, 10 ms CPU); error paths that hide failures; text a user sees that is not plain and short; abstractions, options or files the ticket did not ask for.
- This PR is the core of the product: the live agent. The branch starts from night-base (main plus the T00 skeleton), so read the diff with git diff origin/night-base...HEAD. The builder is pushing three small follow-up changes while you read (one retry on a no-citation run, an optional meta.official_domains field, verifyGuide returning { guide, cost_usd }): git pull before you finish and review the final HEAD.
- Evidence levels (agent/levels.ts) are the heart of "sound judgment about evidence". Try to break them: can a page make a blog count as official through the DOMAINS line? Can a claim end up "docs" without a quote that is really on an official host? Can the agent ever emit "tested"? What happens to a claim with several refs of different levels? Are look-alike hosts handled (docs.github.com.evil.example, githubusercontent.com)?
- Parsing (agent/parse.ts): malformed lines, a claim split across text blocks, citations attached to the wrong line, pipes inside claim text, very long lines, lines that try to forge another section or an NF line.
- Prompt injection: fetched pages are untrusted. Read the prompts and say what a hostile page could make the run do or write, and what limits the damage.
- Failure paths: refusal, max_tokens, pause_turn beyond 3 resumes, the API erroring mid-stream, a guide that fails Guide.parse. Each must end in exactly one clear error event, with no half-written guide.
- Cost accounting against agent/config.ts prices, including cache tokens and the per-search fee.
- Check every Claude API parameter, beta header and model id in the request against the claude-api skill (load it). Say which ones you could not confirm.
- Do not make real API calls: the tests are offline.
Rules: read-only. Do not edit, commit, push, merge, deploy or run any remote command. Nobody is watching your terminal: if a command is blocked, write it into your report and move on; never work around auto mode. If you use sub-agents, tell each one never to run any orca orchestration command; only you report.

Deliver: post your findings as one comment on the pull request (gh pr comment 4 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, or nit), file and line, what is wrong, a concrete failure it causes, and the smallest fix. End with a clear recommendation: merge, merge after the listed fixes, or do not merge. Keep it short: no praise, no summary of what the code does.
