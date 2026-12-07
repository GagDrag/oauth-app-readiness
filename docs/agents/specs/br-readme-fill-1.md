# README fill 1: "Who built this" in order, and the GitHub setup attempt

You are a writer and fact-checker for the repo GagDrag/oauth-app-readiness (a take-home for Composio: OAuth app readiness guides). Work in this new worktree on a new branch from main, open ONE pull request, then worker_done. No API spend, no remote commands. Small job: change only the lines named here.

## A. "Who built this" (README.md line 55 and its TO FILL at line 57; docs/how-i-used-agents.md lines 3 to 7)

The owner's ruling, word for word: keep "I approved the specs, tickets and rules"; keep the 18-PR count but put it in order (from which PR independent review became the rule) and say how #44's drafts were checked instead, if that is true.

So: the sentence "I approved the product spec, the tickets and the working rules" stays as it is (the owner confirms it). Rewrite only the part about reviews, in time order, from facts you count yourself on GitHub (gh pr list --state merged --limit 100; for each merged pull request, did an independent reviewer agent post a review comment before the merge? gh pr view N --json comments,mergedAt). Find:
1. The recount today: how many merged pull requests, how many with a reviewer comment, how many test-merged only (list them by number). The last count was 30 of 48 and 18; pull requests #51, #52 and #54 merged since (#54 is docs only: the worker specs, merged by the orchestrating agent without a reviewer; say so if you count it).
2. From which pull request independent review became the rule: the first number after which every pull request that changed the product, the guides or the agent had a reviewer. Say what the exceptions after that point are and why (I expect #44, the 87 drafts, and docs-only #54; check, do not trust me).
3. How #44's drafts were checked instead of a pull-request review, only what the repo proves: the verifier ran on every claim; a spot-check of 5 guides and 50 checks (find the record and its numbers: docs/measurements/t17.md); the label "agent draft, not hand-checked" on every draft; the later re-verify of 320 claims (pull request #49, which did have a reviewer). If any of these is not in the repo, leave it out.
Then write the paragraph so a reader gets the order: early pull requests were test-merged only (name the ones that mattered: #9, #13, #31), then review became the rule from #N, then the exceptions. Keep it about as long as it is now. Keep the TO FILL mark for the final recount, with today's numbers.

## B. The GitHub setup attempt

The first of three real setup attempts is done (GitHub; Google and Slack are still to come). The field notes are in another worktree until their pull request lands: C:/Users/Eronix/Code - Orca Workspaces/Composio-Task/t13-setup-attempts/data/field-notes/github.json (read only; seven steps with minutes). Fill these lines with what the notes say and nothing more; keep a TO FILL mark for Google and Slack on each:
- README.md:23 (the "Agents attempting the setup" row of the asked/where table), README.md:72 ("Tested by us": say only what is true today; no claim carries the level until the notes are loaded, unless the field-notes pull request says otherwise)
- docs/evidence.md:26, docs/how-i-used-agents.md:26, docs/demo.md:117
What matters to a Composio reviewer: what the agent did alone (registered the OAuth app, filled and saved the auth config, cleanup), what only the owner could do (sign in to Composio, make the client secret behind a passkey, click Authorize), how long it took (about 25 minutes of work plus a 35-minute wait for the sign-in: add the minutes yourself), and what it showed about Composio's form (the default scopes ask for full control of private repositories; the redirect URI on the form). Link to data/field-notes/github.json as a path that will exist once that pull request merges, and say so in the pull request body.

## Rules for the text
First person, plain words, short sentences, no sales tone. Run the humanizer skill (humanizer:humanizer) on every changed line. Every number must come from a file or GitHub: list each number with its source in the pull request body. npm test once, secret scan (npm run scan if it exists; see package.json), push, open the pull request, worker_done with the numbers you found for A1 and A2 and your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
