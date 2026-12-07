# How I used agents, in full

I designed and ran this project. I chose the problem framing, the evidence levels, the eval bar and the spend limits, and I decided the product questions that changed the result. A team of Claude Code agents did the research, code and checks, working from written specs: I approved the product spec, the tickets and the working rules; inside those, an orchestrating agent wrote each worker's brief from my instructions and ruled on smaller questions, and one of its rulings was wrong (the auth config step, below). At first, many pull requests were merged on tests alone, with no reviewer. They include the auth config fix to all 13 guides (#9), the writer-prompt fixes (#13) and the daily-cap clamp (#31). From #39 on, an independent reviewer agent checked every pull request but two: the 87 drafts (#44) and the worker specs (#54, docs only, merged by the orchestrating agent). The drafts were checked another way: the verifier ran over all 87, an independent agent spot-checked 5 of them (50 checks), each one is labelled "Agent draft, not hand-checked", and the later re-verify of 320 claims (#49) had a reviewer. The specs are in [docs/agents/specs/](agents/specs/). The five calls that changed the result are in the [README](../README.md#how-i-used-agents).

> **TO FILL (owner): recount the merged pull requests before submission.** Today: 32 of 51 had a reviewer agent, 19 had none.

- The master session writes no code. It writes each worker's brief from my instructions, answers workers' questions, brings me the calls that are mine, and is the last check before a merge.
- Builders work each on its own branch and worktree, under a written spec and a ticket ([docs/agents/specs/](agents/specs/), [docs/tickets/](tickets/)). There are 65 specs on main. Most specs that spend API money set a cap; ac-t14, which ran the paid verifier over the 13 hand-checked guides, did not.
- Every pull request but one was test-merged before it reached main (unit tests, typecheck, build, secret scan). 32 of the 51 merged pull requests also got an independent reviewer: a fresh agent that did not write the code, told to look for false claims in the change, to run the tests, to break new rules on purpose and see a test fail, and to make no API calls ([an example spec](agents/specs/ae-review-pr16.md)). The other 19 had none: #9 to #15, #17, #23, #25, #26, #28, #31, #33, #34, #37, #38, #44 and #54. From #39 on, only #44 and #54 went without one.
- Research workers found the provider facts, and an independent checker re-opened the riskiest claims.

What my review process caught before merge:

- A wrong ruling I had left to the master session. It had split the auth config step into an agent step that creates the auth config, then a "you" step that pastes the secret. The second check on [PR #6](https://github.com/GagDrag/oauth-app-readiness/pull/6) found that Composio requires the client ID and secret to create an auth config, so the agent step could not come first. [PR #9](https://github.com/GagDrag/oauth-app-readiness/pull/9) fixed it in all 13 guides.
- Holes in the number guard. A loosened guard let "up to 10 of your customers" pass against a source that said "10 business days", "March 31st" against "March 15", and "Q3" against "Q1". The reviewer listed five such holes before merge ([PR #19](https://github.com/GagDrag/oauth-app-readiness/pull/19)).
- A deploy step that would have uploaded secrets. The owner step in the PR body, a plain `npx vercel deploy --prod` from the repo root, would have uploaded `.dev.vars`, with the API key, to Vercel. The step was never run, and the deploy is now prebuilt only ([PR #21](https://github.com/GagDrag/oauth-app-readiness/pull/21)).
- Any github.com page counted as an official source, so a stranger's README on GitHub would have shown as "Docs say". Now only GitHub's docs count, and gists, READMEs, issues and wikis are community ([PR #4](https://github.com/GagDrag/oauth-app-readiness/pull/4)).
- A guide with zero sources would have been saved as a normal guide, after a change removed the uncited-research retry. This was caught on [PR #30](https://github.com/GagDrag/oauth-app-readiness/pull/30), which is still open and fixed it in ea06cf6. It is not what runs today.

What did not work:

- The one pull request merged without a test-merge, #9, turned main red (1 of 225 tests failing) until #10 fixed it.
- The master's rulings can be wrong, as the auth config case shows. Only the reviewer layer caught it.
- Workers do not always hold a budget. The round 2 worker went 0.27 USD over its revised cap ([t16-round2.md](measurements/t16-round2.md), Money).
- Tests written by agents checked too little at first. The first browser test checked 3 guides and missed 3 others with the same sideways-scroll bug at 360 px ([docs/e2e.md](e2e.md)).
- Agents cannot sign in for me. In the GitHub setup attempt the agent registered the OAuth app, saved Composio's auth config and did the cleanup. I had to sign in to Composio, make the client secret (GitHub asked for my passkey first) and click Authorize. The seven steps took about 25 minutes of work, plus a 35-minute wait for me to sign in. Composio's form shows the v1 redirect URI (/api/v1/auth-apps/add), and its seven default scopes include repo, which GitHub showed as full control of private repositories ([field notes](../data/field-notes/github.json)). **TO FILL (owner): Google and Slack.**

## Other decisions

- Three stages: your own account, limited outside use, unlimited use. The clock stops at the production gate, and a marketplace listing gets its own line ([ADR 0002](adr/0002-clock-two-ends-at-production-gate.md), [ADR 0010](adr/0010-three-stages-and-schema-additions.md)).
- Two model calls with a claim table between them. The research call writes one fact per line with its citations; the writer has no tools, cites claim ids, and a number guard drops numbers the claims do not hold ([spec section 6](spec.md)).
- The guide shows first and the verifier runs after, so a claim can drop a level while you read, in exchange for a fast first view ([ADR 0004](adr/0004-evidence-levels-and-rules.md)).
- The agent runs on Vercel. Workers Free allows 10 ms of CPU a request; with the agent inside, the Worker took 29 to 305 ms, and now 2 to 4 ms ([ADR 0011](adr/0011-agent-run-on-vercel.md), [cpu.md](measurements/cpu.md)).
- Spend guards: each run reserves 0.60 USD when it starts, so parallel runs cannot pass the daily cap together while no run costs more than its reserve (the dearest so far cost 0.424 USD). A hand-checked guide is never re-run, and a draft is reused for 30 days ([ADR 0007](adr/0007-spend-limits.md), [worker/limits.ts](../worker/limits.ts)).
- The agent brief with STOP lines ([ADR 0006](adr/0006-agent-brief-per-guide.md)).
