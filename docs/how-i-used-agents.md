# How I used agents, in full

I made the product and evidence decisions; agents did the volume. I set the rules: how much money each step may spend, what goes public, the product calls and the quality bar. A master session applied those rules: it ruled on review findings inside them, brought me every call outside them, and did the final test-merge. The five calls that changed the result are in the [README](../README.md#how-i-used-agents).

- The master session writes no code. It writes specs from my decisions, answers workers' questions, brings me the calls that are mine, and is the last check before a merge.
- Builders work each on its own branch and worktree, under a written spec and a ticket ([docs/agents/specs/](agents/specs/), 42 specs; [docs/tickets/](tickets/)). Each spec that spends API money sets a cap.
- Every pull request gets an independent reviewer: a fresh agent that did not write the code, told to try to make it lie, to run the tests, to break new rules on purpose and see a test fail, and to make no API calls ([an example spec](agents/specs/ae-review-pr16.md)).
- Research workers found the provider facts, and an independent checker re-opened the riskiest claims.

What my review process caught before merge:

- A wrong ruling I had left to the master session. It had split the auth config step into an agent step that creates the auth config, then a "you" step that pastes the secret. The second check on [PR #6](https://github.com/GagDrag/oauth-app-readiness/pull/6) found that Composio requires the client ID and secret to create an auth config, so the agent step could not come first. [PR #9](https://github.com/GagDrag/oauth-app-readiness/pull/9) fixed it in all 13 guides.
- Holes in the number guard. A loosened guard let "up to 10 of your customers" pass against a source that said "10 business days", "March 31st" against "March 15", and "Q3" against "Q1". The reviewer listed five such holes before merge ([PR #19](https://github.com/GagDrag/oauth-app-readiness/pull/19)).
- A deploy step that would have uploaded secrets. The owner step in the PR body, a plain `npx vercel deploy --prod` from the repo root, would have uploaded `.dev.vars`, with the API key, to Vercel. The step was never run, and the deploy is now prebuilt only ([PR #21](https://github.com/GagDrag/oauth-app-readiness/pull/21)).
- Any github.com page counted as an official source, so a stranger's README on GitHub would have shown as "Docs say". Now only GitHub's docs count, and gists, READMEs, issues and wikis are community ([PR #4](https://github.com/GagDrag/oauth-app-readiness/pull/4)).
- A guide with zero sources would have been saved as a normal guide, after a change removed the uncited-research retry. This was caught on [PR #30](https://github.com/GagDrag/oauth-app-readiness/pull/30), which is still open and fixed it in ea06cf6. It is not what runs today.

What did not work:

- The master's rulings can be wrong, as the auth config case shows. Only the reviewer layer caught it.
- Workers do not always hold a budget. The round 2 worker went 0.27 USD over its revised cap ([t16-round2.md](measurements/t16-round2.md), Money).
- Tests written by agents checked too little at first. The first browser test checked 3 guides and missed 3 others with the same sideways-scroll bug at 360 px ([docs/e2e.md](e2e.md)).
- Agents cannot log in for me, so I do the setup attempts myself in the browser.
