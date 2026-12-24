---
id: KNW-AI-001
type: concept
epistemic: battle-tested
authority: guidance
stacks: [any]
layers: [ai-engineering, context]
triggers: []
last_verified: 2026-12-24
ttl_days: 365
---

# Context Compiler Architecture vs. Blind Vector RAG

- **Why Blind RAG Fails in Code Engineering:** Embedding cosine similarity retrieves topically related prose (old brainstorms, generic notes) while missing exact binding constraints that share few keywords with the prompt (e.g., sibling UI views or strict SQL defaults).
- **4-Stage Context Compiler Pattern:**
  1. Detect `mode` (`code | plan | debug | review`), `stacks`, and touched `files`.
  2. Resolve deterministic matches first (L1 SpecOS maps/siblings/lessons + L2 glob/stack/layer immunity cards).
  3. Augment optionally with local weighted BM25 search (`04-knowledge-graph/`) while hard-blocking `06-quarantine-inbox/` in coding modes.
  4. Pack strictly within `tokenBudget` ordered by Authority Precedence (`L1 Hard > L2 Hard > Taste > Playbook > Concept`), emitting 1-line lazy pointers for overflow.
