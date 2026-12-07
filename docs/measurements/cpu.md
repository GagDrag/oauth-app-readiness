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

Measured on 2026-12-06 on the deployed Worker (Workers Free) with `wrangler tail`, `cpuTime` per request; every outcome ok. Two real runs through the Vercel function, started with the temporary measure route (removed since). Each run makes two Worker requests: the proxy request, which lasts the whole run, and the settle request the function sends at the end.

| Run | App | Worker request | CPU ms | Wall ms |
|---|---|---|---|---|
| 1 | Asana | POST /api/_measure (the proxy path) | 4 | 750 |
| 1 | Asana | POST /api/_internal/settle | 3 | 264 |
| 2 | Discord | POST /api/_measure (the proxy path) | 2 | 627 |
| 2 | Discord | POST /api/_internal/settle | 2 | 469 |

Run 1: 39.7 s to done, 0.164 USD, 17 of 26 claims verified. Run 2: 30.5 s, 0.182 USD, 4 of 18 verified. First byte to the browser in 0.8 to 0.9 s.

## After the server-side name check (PR #65), 2026-12-08

Read by the orchestrating agent with `wrangler tail` on the deployed Worker right after a deploy, so the first request hit a new isolate. 22 requests captured, 0 to 4 ms of CPU each: the first POST /api/generate after the deploy took 4 ms, and the near-miss refusals ("Did you mean …?") took 0 to 3 ms. An earlier capture the same night showed 3 and 5 ms on two requests. All under the 10 ms limit; this is one night's capture, not a load test.

## Conclusion

Before, the agent cost the Worker 29 to 305 ms of CPU per request against a 10 ms limit.
After, each Worker request costs 2 to 4 ms; this is two runs, not a load test.

## Decision

1. Every step of the agent was 3 to 30 times over the 10 ms limit, and Cloudflare's docs promise nothing above it.
2. Workers Paid was refused, and one request per step still left every step over the limit.
3. So the agent run moves to one Vercel function on the free Hobby plan; everything else stays on Cloudflare.
4. The Worker no longer parses the run: it pipes the stream through, and D1 checks the guide the function posts back.
5. If a Worker request ever goes over 10 ms, look at what that request still does before moving anything else.
