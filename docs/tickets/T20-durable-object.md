# T20: Durable Object for runs (optional)

**Lane:** B. **Depends on:** T15, and only if T15 measured lost work on tab close and the master says go. **Branch:** `t20-durable-object`.

## Goal

Move the run into one `GuideRun` Durable Object per slug so a closed tab does not lose a paid run, two viewers share one run, and a reload replays events.

## Read first

docs/spec.md sections 6, 7; docs/research/agent-design.md section 7; docs/measurements/t15.md.

## May touch

`worker/`, `wrangler.jsonc`, `migrations/`.

## Work

SQLite-backed DO (Free plan). It calls `runGuide` unchanged, appends events to its storage as they come, and streams them to every connected client; `ctx.waitUntil` keeps it alive after disconnect. The running-row logic moves into the DO.

## Done when (evidence)

Close the tab mid-run, reopen `/new?q=<same app>`: the run completes and the guide appears; one run in the `runs` table. Measured CPU recorded.

## Skills to load

cloudflare:durable-objects, cloudflare:workers-best-practices.

## Must not

Start without the master's go. Change `runGuide` or the event shapes.

## Ground rules (every ticket)

- Read docs/spec.md first. It is the contract. Read GLOSSARY.md and use its words exactly. ADRs in docs/adr/ are settled.
- Branch `t20-durable-object` from the latest `main`. Open a pull request to `main` with `gh pr create`. The master reviews and merges.
- Commit with the repo's existing git identity (GagDrag). No "Co-Authored-By" line and no "Generated with" line in commits or the PR body.
- Touch only the paths listed under "May touch". Need a change anywhere else, especially `shared/`? Ask the master; do not make it.
- Before every push: `npm test`, `npm run typecheck`, `npm run build`, `bash scripts/secret-scan.sh`. Never commit `.dev.vars`, a key, a client secret or a token.
- Smallest change that fully does the job. No abstraction, option or page the spec does not ask for. Plain words in any text a user sees.
- Done means the evidence below is pasted into the PR body.
