# Verify: re-check the 15 riskiest research claims

## Context
This repo (C:/Users/Eronix/Code/Composio-Task) builds "OAuth app readiness guides" for a Composio take-home. Research workers wrote docs/research/*.md today. docs/research/claims-to-recheck.md lists the 15 claims most likely to be wrong or to embarrass us. You are an independent checker: you did not write those claims, and your job is to try to break them. The product is graded on "sound judgment about evidence".

## Task
For each of the 15 rows, open the live sources named in "How to settle it" (and the original source at the file and line given), and decide: confirmed, corrected (give before and after), or could not verify (say what blocked you). Quote the exact sentence that settles it, with its URL and today's date (2026-12-06). Prefer official provider pages. Where official and community sources disagree, say so and keep both quotes. Do not soften a claim to make it pass: if the source does not say it, the claim is corrected or unverified.

## Deliverable
Write docs/research/claims-recheck-results.md only: a short summary (how many confirmed, corrected, could not verify), then one section per claim with: the claim as written, verdict, the settling quote and URL, the corrected wording if any, and the evidence level the guide should show (Docs say, Community reports, Unverified). End with any new risky claim you noticed on the way.

## Rules
- Read-only web research and unauthenticated HTTP calls. Do not log in, create accounts, accept terms or pay.
- Do not edit any other file. Do not commit, branch or push: the master commits.
- You may use sub-agents for the fetching; re-open every settling URL yourself before you report it.
- Nobody is watching your terminal: avoid shell commands that contain a dollar sign followed by a brace, backticks or heredocs, and use your file tools to write files.
- Plain words, short sentences.
- Report with worker_done: the counts, each corrected claim in one line, and what the master must decide.
