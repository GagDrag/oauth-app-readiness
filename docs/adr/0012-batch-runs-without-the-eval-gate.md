# The batch of 87 runs although the eval failed, and every batch guide is labelled an agent draft

_Decided by the owner on 2026-12-07. Supersedes the part of ADR 0003 that held the batch until the eval passes; the rest of ADR 0003 stands._

ADR 0003 held the batch of 87 agent guides until the live agent passed the eval against the 13 hand-checked guides. The eval failed in every run: the best run passed 7 of 9 checks, with 27 of 65 key facts stated against 46 needed (docs/measurements/t16.md). The owner decided: "The eval gate is our own quality bar, not part of the brief. The brief's goal is a library of 100 guides, so we do the batch. Do not hide the failed eval."

So the batch runs the 87 apps of `data/batch/list.json` in rank order, most-requested first, through the same agent and verifier as the live site, capped at 40 USD. A failed run is retried once; a guide that still fails validation is not published. If the cap or the clock stops the batch early, the most useful guides are already in, and the rest stay "Generate on demand". The floor is 50 guides in the library (hand-checked and agent drafts together) before submission; the target is all 100.

## What stays

- Every eval run is published, FAILs included, on /report and in docs/measurements/. The eval stays our bar for the agent; the batch does not claim to pass it.
- Every batch guide carries the Agent draft badge, shown as "Agent draft, not hand-checked", and its verified share. The library lists the 13 hand-checked guides first, then the agent drafts under their own heading.
- The verifier's evidence levels stay on every claim, and it can only downgrade one. An agent draft never holds Tested by us (ADR 0004).
- The hand-checked guides are the trusted ones. A batch file never replaces a hand-checked guide.

## Why

The brief asks for a library of about 100 guides. The eval gate was our own bar, added so we would not publish guides from an agent we had not measured. The agent is now measured, and the measurement is public. A labelled draft with its verified share tells the reader how many of the stated claims were confirmed against their sources, not how complete the guide is (the eval found 27 of 65 key facts stated); an empty row tells them nothing.

## Trade-offs

- Up to 87 guides that fail our own bar go live. The label, the verified share and the published eval are what keep a reader from mistaking them for hand-checked guides.
- About one run in six failed outright in eval run 3, so some apps may end without a guide even after the retry. They stay "Generate on demand".
