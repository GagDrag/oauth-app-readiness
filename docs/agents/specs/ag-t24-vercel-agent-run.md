# T24: move the agent run to one free Vercel function (Worker stays the front door)

You are a builder for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Test first. Open a pull request against main, do not merge, report with worker_done.

## Why

The owner will not pay for Workers Paid. Workers Free allows 10 ms of CPU per request and answers with error 1102 above it. I measured the real agent on the deployed Worker (Workers Free, wrangler tail, cpuTime per request, all outcome ok, none killed):

| Step | Slack CPU ms | Gmail CPU ms |
|---|---|---|
| research | 109 | 201 |
| write | 112 | 87 |
| verify | 70 | 29 |
| full run (one request) | 174 | 305 |

An earlier research-only run was 93 ms. Every step is 3 to 30 times over the limit. Cloudflare did not kill these 9 requests, but its docs promise nothing above 10 ms, so the agent run moves out. Everything else stays on Cloudflare.

## The design (the owner's, follow it)

- browser to Worker: Turnstile, the per-IP limit, the daily cap and the spend reserve are checked in the Worker, as today.
- Worker to Vercel function: protected by a shared secret in a header. The Worker pipes the response stream straight through to the browser without parsing it.
- Vercel function (Node runtime): runs the existing agent module (runGuide, unchanged) and streams the same progress events the Worker streams today, so web/live needs no change. When the run ends it POSTs the result to an internal Worker route (same shared secret), and only after the Worker has answered does it send the final done event. "Verified guide saved before done" must stay true.
- The internal Worker route saves the guide to D1 and settles the run (cost, status), for success and for failure (RunError carries cost_usd and retryable).
- ANTHROPIC_API_KEY lives only in Vercel. The shared secret lives in both. Nothing goes in the repo. After this pull request the Worker must not need ANTHROPIC_API_KEY at all; list anything that still reads it.

## What I need from the code

1. Every Worker request stays under 10 ms CPU: the proxy request (no parsing, no TransformStream that touches chunks) and the internal save route (keep it cheap: the function validates the guide with the Guide schema and checked() before it posts; the Worker checks the secret, the run and the size, and does as little parsing as it can). Say in the report what the Worker still parses and why.
2. Trust boundaries, none loosened:
   - The function is public on the internet. Without the right secret it answers 404 and does nothing. Compare in constant time. POST only. Cap the body size. Validate the query with the same rule the Worker uses.
   - The internal Worker route: same secret, constant time, 404 otherwise, body size cap, the run id must be a run that is running right now, it settles once (a second post for the same run changes nothing), the slug must match the run, and the hand_checked guard on the upsert stays. A replayed or forged post can never overwrite a guide or change a finished run.
   - The function posts only to the Worker URL from its environment, never to a URL from the request.
3. configured(env) also needs the function URL and the shared secret. Without them: the same 503 not_configured as today. If the function cannot be reached or answers with an error before the stream starts, the reserve is released and the user gets a plain message.
4. A run whose browser goes away still ends properly: the function finishes and posts the result (use what the platform gives for work after the response, check the docs), or the existing lost-run rule (10 minutes) fails it.
5. The temporary measure route (worker/measure.ts, behind MEASURE_TOKEN) stays for one more round but changes: it now starts a run through the same proxy path, skipping only Turnstile and the per-IP limit, so I can measure the Worker CPU after the move. Remove the step modes that ran the agent inside the Worker, and worker/measure-step.ts if nothing uses it. I delete the route and the secret after the measurement.
6. Local development still works: the function can be started as a plain Node server on a port (one small script) so wrangler dev can point at it. Document the two commands in the README dev section, short.
7. Vercel: load the docs with the Context7 tools first (resolve-library-id, then query-docs, one concept per query) and do not write from memory: how a Node function streams a response, the max duration on the Hobby plan and how to set it, how work after the response is kept alive, how to deploy only functions from a repo that also holds a Vite app that Vercel must not build, which Node version. One Vercel project, Hobby plan, no paid feature, no extra dependency unless the docs require it. Set the max duration to what a run needs (a run takes 40 to 70 seconds, with one research retry up to about 150).
8. You do not run any vercel command that touches the account (login, link, deploy, env) and no wrangler remote command. Hand me the exact commands in order: vercel link and deploy from the repo root or the folder you chose, the env var names for vercel env add, the wrangler secret names, the wrangler var names, and how to remove ANTHROPIC_API_KEY from the Worker afterwards. Names only, never values.
9. Tests first, with fakes, no real API calls and no spend: the proxy route (secret header sent, body piped untouched, 503 when not configured, reserve released when the function fails before the stream), the internal route (wrong secret 404, unknown or finished run refused, second post ignored, slug mismatch refused, hand_checked guard, cost settled on failure), the function handler (wrong secret 404, events streamed in order, result posted before done, failure posted with its cost, a failed post to the Worker ends the stream with an error and not with done).
10. Write docs/measurements/cpu.md: the table above as "before", an empty "after" table for me to fill, and five plain lines on the decision. Add one short ADR in docs/adr/ (hard to reverse, surprising, a real trade-off: Workers Paid refused, per-step split still over 10 ms).
11. Do not change agent/ internals (two other pull requests are open there: #19 and a verifier fix); import them. Do not change the event shape the browser reads.

Run npm ci, npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

