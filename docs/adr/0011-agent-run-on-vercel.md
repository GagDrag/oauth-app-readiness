# The agent run moves to one free Vercel function; the Worker stays the front door

Workers Free allows 10 ms of CPU per request. The agent run measured 29 to 305 ms per request on the deployed Worker (docs/measurements/cpu.md), and splitting it into one request per step (research, write, verify) still left every step 3 to 30 times over. Cloudflare did not kill those requests, but nothing above 10 ms is promised. The owner refused Workers Paid.

So the run moves to one Node function on Vercel's Hobby plan (free, max duration 240 s of the 300 s Hobby allows). Everything else stays on Cloudflare: the browser still talks only to the Worker, which checks Turnstile, the per-IP limit, the daily cap and the reserve, then calls the function with a shared secret and pipes its event stream back without reading it. At the end of the run the function posts the result to an internal Worker route with the same secret, and sends done only after the Worker has saved it. D1 checks that guide (valid JSON, the run's slug, agent-made) so the Worker parses nothing.

## Trade-offs

- Two platforms and two deploys. ANTHROPIC_API_KEY lives only on Vercel; RUN_SECRET lives on both and must match.
- The function is public on the internet. Without the secret it answers 404 and does nothing; it posts only to the Worker URL in its own environment.
- A run now crosses the network twice more (Worker to function, function to Worker). If the function cannot start, the reserve is released at once. If the settle post never arrives, the existing lost-run rule fails the run after 10 minutes and keeps its 0.60 USD reserve.
- Moving back means Workers Paid or a run that fits in 10 ms of CPU; neither is in sight.
