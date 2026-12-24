---
id: KNW-AI-002
type: concept
epistemic: battle-tested
authority: guidance
stacks: [any]
layers: [ai-engineering, security, swarm]
triggers: []
last_verified: 2026-12-24
ttl_days: 365
---

# Write-Gated Swarm Memory (Preventing Multi-Agent Poisoning)

- **Threat Model:** In parallel agent swarms (coders, testers, researchers), allowing any subagent to mutate shared long-term memory directly lets a single hallucinated diagnosis corrupt future sessions across every project.
- **Read-Many, Write-Gated Pattern:**
  * All agents read `01`–`05` concurrently via MCP (`brain_context`, `brain_search`, `brain_premortem`).
  * Any agent proposing a new lesson calls `brain_propose`, which writes strictly inside `06-quarantine-inbox/proposals/` after running `sanitizer.mjs`.
  * Promotion into `02-global-immunity/` happens only via `brain promote` after verifying concrete evidence (failing→passing test, diff, or measurement) and checking contradictions/duplicates.
