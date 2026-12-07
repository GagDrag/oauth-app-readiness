# Review pull request #19 (agent round 2: parser, number guard, writer prompt)

You are a code reviewer for the repo GagDrag/oauth-app-readiness, on a new worktree from main. Review pull request #19 (gh pr view 19, gh pr diff 19; read with git diff origin/main...origin/GagDrag/agent-round2, or check the branch out read-only). You did not write this code: look for what is wrong with it.

Use the skill mattpocock-skills:code-review. The spec side is docs/spec.md (section 4 Rubrics, section 10 pass line), docs/measurements/t16.md, docs/measurements/t16-round2.md and the PR body. Load the claude-api skill before judging anything about the research or writer requests.

This is the live agent. Its guides are shown to developers with evidence labels, and its eval result is public. The first eval round failed honestly. This PR must make the agent better, never make the numbers look better. Try to break it:
- Number guard (agent/write.ts). It was loosened: 3LO, 1024x1024, "50 with", "2020 community" no longer fire, and a year-shaped number is compared without its next word. Find a real unsupported number that now gets through: a limit, a day count, a user cap, a price, a year used as a deadline. The new fallback keeps supported sentences or the shortest referenced claim: can it output a number or a statement that no referenced claim holds, or a sentence that reads wrong out of context?
- Parser (agent/parse.ts). The repeat-dropping and the dropped typed URL: can a real second claim, or a claim's own text, be dropped? Can a claim keep a citation that belongs to another line? Guide text and page text are untrusted: can a page make the parser attach its text to a claim?
- Prompts (agent/prompts). No provider name and no provider fact may be in a prompt (that would be teaching to the 13 eval apps). Check every new sentence. Check the new rules against spec section 4 Rubrics word by word: difficulty is the kind of gate, test users are limited, track 1 is the multi-user path with Composio's default scopes. The redirect URI rule must agree with web/lib/brief.ts (default from the toolkit page's auth fields). Does any rule push the writer to guess a band or a difficulty instead of saying unknown?
- The --raw recorder (scripts). Can it write a key, a header or a token into a file? Are any recordings committed?
- docs/measurements/t16-round2.md: do the numbers in it match the PR body and each other? Does it say plainly what was not measured and that the cap was passed?
- Worker CPU: the agent runs on Workers Free. Does any new code do heavy work per chunk or per claim (regex over the whole text in a loop)?
- Run npm ci, npm test, npm run typecheck, npm run build and bash scripts/secret-scan.sh. Break two of the new rules locally to see a test fail, then restore.
- Do not make real API calls.

Read-only: do not edit, commit, push, merge or deploy. Post your findings as one comment on the pull request (gh pr comment 19 --body-file <file>, written with your file tool), then report with worker_done. Each finding: severity (blocker, should fix, nit), file and line, what is wrong, a concrete failure, the smallest fix. End with merge, merge after the listed fixes, or do not merge. Short: no praise.

## Rules for this session


## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.

