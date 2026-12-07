# Last look at pull request #43 (UI pass, rounds 2 and 3) before it merges

You are an independent reviewer for the repo GagDrag/oauth-app-readiness. Pull request #43 (branch GagDrag/ui-ux-pass, head b2aec32) is the UI pass. The owner has approved its look. It was reviewed once after round 1 (read that review and the pull request body with its Round 2 and Round 3 sections: gh pr view 43 --json body,comments). Rounds 2 and 3 have not been reviewed. Work in this new worktree: check the branch out here, then merge origin/main (8e36c77 or later) into it locally without pushing, and test that merged state. No API spend, no remote commands, never submit the form on the live site, change no files on the branch, ONE comment on the pull request, then worker_done. The machine is short of memory: run one server and one browser at a time, and stop your servers when done.

Everything runs locally (README Dev section: migrations, npm run load:local for 100 guides, Turnstile test keys in your own .dev.vars, no API key; pick a free port, not 5173, 5191 or 5291).

Check, and try to break it:
1. Every item of the first review is really fixed (the bot check that fails or needs a click shows a plain message and a way forward, with each Turnstile test key; no run panel on 403, 409, 429, 500, 503; search by URL and alias; partial names never open a guide; sticky column and focus; /report headline; counts in spec 11).
2. The owner's two conditions, word for word: "(1) on /report at 1280 the "Result" column is cut off on the right; (2) under prefers-reduced-motion, the run panel's looping progress bar must stop moving (show a static or stepped progress instead)". Measure both yourself at 1280 x 720 and 360 x 640: no clipped cell or sideways scroll on any /report table; with reduced motion emulated, no running animation anywhere on the run panel in each phase, and progress still shown by phase.
3. Red-team items (docs/redteam.md 3, 6, 7, 10 and the Try again button): the count wording when claims could not be re-checked (guide header, live result, Markdown, agent brief all agree); no time text that only repeats the band; the reconnect line only for managed and managed-with-a-caveat apps, in both places; the one sentence for an app not in Composio is true and uses GLOSSARY words; failed reads say plain words; the Try again button's contrast on the failed state at both sizes.
4. Nothing true was lost: every evidence chip, level, verify state, source link, quote and "Not found" entry that main shows on a guide is still reachable on the branch (compare three guides: gmail, asana, one draft with many "could not re-check"); exports (Copy as Markdown, Copy agent brief) carry the same facts as before plus the new count wording.
5. Keyboard only, 360 and 1280: both journeys end to end (library → guide → copy; type an app → live view → result → copy link) with a visible focus ring everywhere, no trap; contrast AA on new colours (measure the green and grey chips, the result panel, the dashed draft chip); headings in order; the page script size (the body says 192 to 202 kB gzip: accept, just confirm).
6. The whole browser suite on the merged state at both sizes, three times if any test fails once (say which are flaky and why); npm test, typecheck, build, secret scan. Then the same suite once more with BASE_URL unset as the README says a fresh clone would run it.
7. After merging main: shared/slug.ts changed on main (co.jp style hosts, localhost and IPs refused, one-letter input refused): the home search uses it; check those inputs on the home page show the plain refusal and start nothing.

Comment: blockers, should-fix, nits, the test counts, and "safe to merge and deploy: yes/no". worker_done: three lines and your context percent.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
