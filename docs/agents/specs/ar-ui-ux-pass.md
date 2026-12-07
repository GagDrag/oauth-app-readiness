# UI/UX pass on the whole site

You are the designer and front-end builder for the repo GagDrag/oauth-app-readiness (live: https://oauth-app-readiness.ojassuniljoshi.workers.dev), in your own worktree on branch GagDrag/ui-ux-pass, started from main. The owner wants the site CLEAN and very clear for a developer who has never seen it. No API spend. Pull request, do not merge: the owner approves the look from screenshots first.

Three plugins are switched on in this worktree for this job: taste-skill (skill design-taste-frontend), impeccable (skill impeccable: audit, critique, polish and the rest) and emil-skills (review-animations and others). Check that you can see them before you start; if one is missing, say so in a first status message and carry on with the others. The repo also has modern-web-guidance: run it before writing HTML or CSS.

Read first: README.md (what the product is), docs/problem.md, GLOSSARY.md (use its words exactly in any text a user sees), docs/spec.md section 8 (pages), web/ (all of it), e2e/ and docs/e2e.md (what the browser tests hold in place).

## The brief, in the owner's order

1. User flow first. Map the two journeys and make each one obvious with no explanation: (a) find an app in the library, read the verdict, follow the steps, copy or share; (b) type any app, watch the live investigation, get the guide, share. One primary action per screen. Write the two maps (screen by screen: what the developer wants, the one primary action, what is in the way today) into the pull request body before you change anything, and again after.
2. Follow the UI/UX laws explicitly and name them in the pull request, each with the change it led to: Jakob (familiar patterns), Hick (few choices per screen), Fitts (big, close targets), Miller (chunk long guides), proximity and common region (group related information), Doherty (feedback in under 400 ms, so the live view shows progress at once), peak-end (the moment the guide finishes should feel like a clear result).
3. Run the taste-skill pass, then the impeccable pass, and list what each changed. taste-skill is written for company websites; this is a tool a developer reads to decide something. Use its judgement on type, spacing, hierarchy and finish, and say which of its rules you declined and why (no stock photographs, no marketing sections, no hero that pushes the library or the verdict off the first screen).
4. Animations: subtle and purposeful only (state changes, the live progress, page transitions), 150 to 250 ms, checked with the emil-skills review-animations skill, and everything respects prefers-reduced-motion.
5. Keep every existing browser test passing, at 360 px and 1280 px, keyboard-only, contrast AA. Today the suite is 52 passed, 18 skipped, 0 failed against the live site (specs 1 to 10, including keyboard, mobile and accessibility). No new dependencies unless a skill makes the case; if one does, stop and ask me first with the case in one paragraph.
6. Before and after screenshots of the home page, a guide page (Gmail, which has two tracks, and one agent-generated guide), the live view (mid-run and finished) and /report, each at 360 and 1280, committed under docs/ui-pass/before and docs/ui-pass/after and shown side by side in the pull request body. Take the "before" set first, from main, before any change.

## Rules that keep the product true

- web/ only (components, CSS, the page shell). Do not change worker/, agent/, shared/, fn/, eval/, data/ or the guide schema. If the design needs a field or an API change, write it in the pull request as a request and design without it.
- Words are part of the product. Keep the evidence levels, badges, verdict labels and the messages the tests and docs/demo.md quote. You may shorten or reorder helper text; if you change any string a test or docs/demo.md names, list it in the pull request so I can rule on it. Never add a claim the data does not make.
- A separate small pull request will soon change the badge text for agent guides to "Agent draft, not hand-checked" and list those guides below the hand-checked ones. I will tell you when it is on main; merge origin/main then, and design for both groups plus the "Generate on demand" list.
- The verdict card must stay complete on the first screen of a guide at 360 x 640 and 1280 x 720 (spec 2 checks it). Tap targets at least 24 px, focus rings visible, tables keep their own scroll region, no sideways scroll at 360.
- The live view: no API calls. Build your screenshots and checks on a recorded or hand-written event stream (the event types are in shared/; Playwright can fulfil /api/generate with a stream, or use an existing fixture). Never submit the form against the live site.
- Run the browser suite against your branch, not the live site: load the local database (README, Dev section; use the Turnstile test keys, no Anthropic key), run the dev server, and run the suite with BASE_URL pointing at it; say which specs cannot run locally and why. Tests may change only where a selector legitimately moved; never loosen an accessibility, keyboard or mobile check to make it pass. Add tests for what you add (reduced motion, the finished-run state).
- Before every push: npm test, npm run typecheck, npm run build, bash scripts/secret-scan.sh.

## Report

When the pull request is ready for the owner's eyes: worker_done with the link, the two journey maps in three lines each, the list of laws and changes, what each skill pass changed, the test counts, and anything you want me to rule on. If your context passes about 70 percent before you are done, write docs/agents/ui-pass-handover.md, push, and report.

## Rules for this session

- Auto mode stays on. Nobody is watching your terminal: if a command is blocked or asks for permission, write the exact command into your report and move to the next item; never work around it. Avoid shell commands with ${, backticks or heredocs; write files with your file tool.
- No remote commands (no wrangler deploy, no remote D1): hand the master the exact command. No logins, no new accounts, no payments.
- Commit as the repo's configured git user. No co-author lines and no "generated with" lines anywhere.
- If you use sub-agents, tell each one never to run any orca orchestration command; only you report, with worker_done. If your context passes about 80 percent, write a handover file in docs/agents/ and say so.
