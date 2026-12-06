# Worker CPU per request, before and after the agent run moved out (ADR 0011)

Workers Free allows 10 ms of CPU per request and answers with error 1102 above it. Measured on the deployed Worker (Workers Free) with `wrangler tail`, `cpuTime` per request.

## Before: the agent ran inside the Worker

All 9 requests ended with outcome ok; none was killed.

| Step | Slack CPU ms | Gmail CPU ms |
|---|---|---|
| research | 109 | 201 |
| write | 112 | 87 |
| verify | 70 | 29 |
| full run (one request) | 174 | 305 |

An earlier research-only run was 93 ms.

## After: the Worker checks, reserves and proxies; a Vercel function runs the agent

To fill in: deploy both sides, open `wrangler tail`, then run `MEASURE_TOKEN=... npx tsx scripts/measure.ts <worker-url> <app> <out-file>` once per app. Each run makes two Worker requests: the proxy request, which lasts the whole run, and the settle request the function sends at the end.

| Request | Slack CPU ms | Gmail CPU ms |
|---|---|---|
| POST /api/_measure (limits, reserve, proxy for the whole stream) | | |
| POST /api/_internal/settle (saves the guide, settles the run) | | |
| POST /api/generate from the site (adds Turnstile and the IP hash) | | |

## Decision

1. Every step of the agent was 3 to 30 times over the 10 ms limit, and Cloudflare's docs promise nothing above it.
2. Workers Paid was refused, and one request per step still left every step over the limit.
3. So the agent run moves to one Vercel function on the free Hobby plan; everything else stays on Cloudflare.
4. The Worker no longer parses the run: it pipes the stream through, and D1 checks the guide the function posts back.
5. If a row above comes out over 10 ms, look at what that Worker request still does before moving anything else.
