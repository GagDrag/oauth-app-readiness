# T19 (draft): the README, "How I built this"

You are a writer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Open a pull request against main with the README draft, do not merge, report with worker_done. No API spend. This is a take-home for Composio ("OAuth app readiness guides"); the README is the first thing the graders read. The brief is the take-home task text, a file the owner keeps outside the repo (read it first; read-only, never edit or copy it into the repo).

## What the graders judge

Understanding of the developer's problem, useful guidance, sound judgment about evidence, thoughtful use of agents. The owner's framing: first person ("I"), titled around "How I built this", decisions first, agents second. Plain words, short sentences, no sales language. Load the humanizer skill and run the draft through it before you push.

## Rules for the content

- Every number comes from a file in the repo (docs/measurements/*.md, data/report.json, docs/e2e.md, eval/results) or from the live site. Never type a number from memory, and say which file it comes from in a short link. If a number is not in the repo, write OPEN: and what is missing; I fill those.
- Say what failed as plainly as what worked. The live agent failed its own eval gate three times (docs/measurements/t16.md; /report on the live site shows the newest run). That is a finding to explain, not to hide: what the gate measures, what the agent gets right (difficulty, cost, time, no invented "tested" claims), what it misses (key facts on pages it never read) and what that means for a reader of an agent-generated guide against a hand-checked one.
- Keep the existing "Where the agent runs" paragraph and the Dev section (move them where they fit; do not lose the commands).

## Shape (yours to improve)

1. What this is, in three or four sentences, with the live URL https://oauth-app-readiness.ojassuniljoshi.workers.dev and what to click first.
2. The developer's problem as I understand it (docs/problem.md, GLOSSARY.md): a developer on Composio's managed OAuth app who must decide when to move to their own app, and what the provider will ask of them.
3. What a guide gives them (the three stages, the verdict card, steps marked "you" or "agent", the agent brief with its STOP rules, Copy as Markdown).
4. Evidence: the levels, what "Verified" means and what the verifier does (re-fetches the page, checks the quote in code, three votes, can only downgrade), the hand-check of 13 guides (data/handcheck, the independent check), "Tested by us" only from real setup attempts (docs/spec.md section 11; those happen later, so write OPEN: for their results).
5. The decisions that mattered, each in two or three lines with its ADR link (docs/adr/): for example three stages, evidence levels in code, the two-call agent, the verifier that can only downgrade, the agent run on Vercel after measuring Worker CPU (docs/measurements/cpu.md), the spend guards (Turnstile, per-IP limit, daily cap, reserve), publishing a failing eval.
6. The eval: the gate, the three runs, the judge story (a noisy judge found and replaced: docs/measurements/t16.md), the two research rounds that did not ship (t16-round2.md, t16-round3.md) and why not shipping them was the right call.
7. How I used agents: one master session that only delegates and is the final check; builders on their own branches; an independent reviewer for every pull request; what the reviewers caught that would have shipped (pick four or five real ones from the pull request comments, gh pr view N --comments: for example the auth-config step ruling that was wrong, the number-guard holes, a plain vercel deploy uploading .dev.vars, the zero-source guide in PR #30, a judge that flipped 13 of 65 verdicts). Specs are in docs/agents/specs. Say what did not work with agents too.
8. Limits and what I would do next. Short.
9. Dev section (as it is) and the test commands (unit, browser tests on the deployed site from docs/e2e.md).

Length: a reader should get the point from the first screen and be able to stop anywhere. No table of contents needed if the headings are clear.

Open items you cannot know, mark as OPEN: the setup attempts and their field notes, whether the batch of agent-generated guides was run, the red-team round, the final test table.

Run npm test and bash scripts/secret-scan.sh before pushing (the README must not break a test that reads it). If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

