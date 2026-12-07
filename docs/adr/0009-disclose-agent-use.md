# The README says in the first person how this was built: my decisions first, the agent team second

"Thoughtful use of agents" is a grading criterion, and hiding the process would waste it. The README has a section "How I built this", written in the first person. It lists the product decisions I made first: the scope as a decision-and-approval guide, the two clocks, the production gate, the evidence rules, the agent brief, and running the batch only after the evals pass (changed by ADR 0012: the batch runs although the eval failed, and the failed eval stays published). Then it describes the team of AI agents I ran for research, coding and checking, under specs I approved, and how I reviewed their output. docs/how-i-used-agents.md shows how I directed them; the agent briefs and tickets are kept out of the repo for length and are available on request. The git history has one contributor.

## Consequences

The statements must be true when the repo goes public: the owner reads docs/spec.md and the final README before submission.
