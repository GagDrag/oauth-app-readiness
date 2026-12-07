# The library is 13 hand-checked guides plus 87 agent-generated ones, and the batch runs only after evals pass (superseded in part by ADR 0012)

_Superseded in part by ADR 0012 (2026-12-07): the batch runs although the eval failed, and its guides are labelled "Agent draft, not hand-checked". The rest stands._

The brief asks for 100 guides but says a few are enough. We hand-check 13 across four difficulty bands and let the live agent generate the other 87, capped at 40 US dollars (cut to 30 apps if cost runs higher). The batch runs only after the live agent passes the evaluation against the 13 hand-checked guides, so we do not publish 87 guides from an agent we have not measured. Every guide carries a badge (hand-checked or agent-generated) and its verified share: how many of its claims the verifier confirmed against the cited source.

## Considered options

- 100 hand-written guides: not possible in the time, and unverifiable.
- 13 guides and an empty index: honest, but does not show the pipeline working at scale.
