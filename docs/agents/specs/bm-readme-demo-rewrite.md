# README and demo script: make the first minute match the site

You are a writer for the repo GagDrag/oauth-app-readiness, on a new worktree from main (8e36c77 or later). The owner has read an independent hiring-panel review of the whole submission (C:/Users/Eronix/Code/Tools-I-Use/Advisor-Composio/hiring-review/REPORT.md: read all of it; sections 1, 2, 3, 5 and changes 1, 3, 4, 10 are yours) and wants it acted on. The README is written in the first person by the owner ("How I built this": decisions first, agents second). It is now stale and contradicts the live site. Every number you write must be checked against a file in the repo, and you name the file next to it in your notes for the fact-checker.

The owner's instructions, word for word:
"1. README top must match the site: 100 apps (13 hand-checked + 87 labelled drafts, with t17 numbers), red-team done with its numbers, re-verify done. Open with a short "what you asked → where it is" table, then "and beyond". Move "the agent fails its own eval" into the evidence section, in plain words. Check every number against the files. Run the humanizer skill on it, as before.
2. First-person AI story on /method and in the README, using the report's wording in section 5, with "the specs I approved" (not "wrote"). List the five calls I made (scope ADR 0001, levels set by code ADR 0004, not shipping rounds 2 and 3, publishing the drafts ADR 0012, the reconnect warning)."
"7. docs/demo.md: live inputs must be apps not in the 100 and not in the red-team, plus a fallback line."
(/method itself is another worker's file: you do the README and docs/demo.md, and you use the same wording for the AI story so the two match; read web/method/Method.tsx on the branch GagDrag/ui-presentation when it exists.)

Sources of truth (read them; quote numbers only from them): docs/measurements/t17.md and t17-unreachable.md (the batch of 87 drafts and the re-verify: 1,437 of 2,218 claims confirmed, median share 70.4%, 16 drafts under half), docs/redteam.md (8 of 10 at the first try, 9 of 10 after one retry), docs/measurements/t27.md on the branch GagDrag/t27-quotes-fallback (eval runs 3, 4, 5; the owner decided today to merge that "hybrid" agent: main's research request first, a quotes request checked by code on the retry; his reasons, word for word: "I accept the noise reading: the 9 apps that ran main's unchanged first request went from 20 to 15 key facts between two runs, so the 27 bar was itself one noisy run. The hybrid removes the no-guide runs, has 0 contradictions and better bands." and "keep the LinkedIn finding as a known limit"), docs/adr (0001, 0002, 0004, 0008, 0010, 0011, 0012), docs/measurements/cpu.md, data/handcheck and docs/research/claims-recheck-results.md (612 checks: 232 confirmed, 369 corrected, 11 could not verify), docs/e2e.md, docs/fresh-clone.md, GLOSSARY.md (use its words), the brief at C:/Users/Eronix/Code/Tools-I-Use/Advisor-Composio/TASK.md (read only) for the "what you asked" rows.

## README

- Top: one paragraph, the live link, then the table "What you asked → where it is" (the brief's asks, each with a link to the page or file, five to eight rows), then "And beyond" (eval, verifier, agent brief, the Composio block with the reconnect cost, spend guards, red-team): short.
- "Where it stands": true today. The library, the drafts and what the label means, the red-team, the re-verify, the eval in plain words in the evidence section (our own bar, stricter than the brief; what passes, what does not, what we did about it; the noise finding; the LinkedIn limit).
- "How I used agents" opens with: the owner made the product and evidence decisions, agents did the volume; the five calls, each one sentence with its evidence and its link; then the team setup. First person throughout; the owner is the subject of the sentences about decisions ("I chose", "I decided"), not "the master agent brought me". Stories of reviewers catching mistakes stay, told as the owner's process.
- It must be short enough to read in three minutes (the brief asks for a short README; it is about 26 KB now): move depth to docs/ and link it. Setup, key decisions, limitations must all still be there.
- Not final yet, leave each as a clearly marked line I can fill and list them in your report: the setup attempts on GitHub, Google and Slack (happening today), the screenshots (re-shot after the new UI is deployed), the final test table, whether the repo is public.
- Then run the humanizer skill on the whole README and apply it.

## docs/demo.md

- The live-generation inputs must be apps that are in no list we have run: not in data/batch/list.json or data/guides, not in docs/redteam.md, and not Procore, Basecamp, Harvest, Twitch, Patreon or Coinbase (those have been or will be run live). Give five candidates with a managed Composio toolkit or a well-known OAuth programme, and say in the checklist that a demo input must never be run before the demo (a run stores the guide, and the next visit opens the stored page).
- A fallback line for "The research found no sources this time" and for a slow run; the badge wording is "Agent draft, not hand-checked"; the library is 100 apps; remove what no longer holds (the batch waiting for the eval, Asana as a fallback). Keep it a six-minute script; count the spoken words.

Deliver: one pull request (README.md, docs/demo.md, anything you move into docs/), do not merge. A fact-checker reviews it line by line after you. Report with worker_done: the link, the list of numbers with their files, the open lines, your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
