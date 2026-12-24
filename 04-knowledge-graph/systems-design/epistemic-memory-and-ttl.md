---
id: KNW-SYS-001
type: concept
epistemic: battle-tested
authority: guidance
stacks: [any]
layers: [architecture, ai-engineering]
triggers: []
last_verified: 2026-12-24
ttl_days: 730
---

# Epistemic Memory Separation & Knowledge Half-Life (TTL)

- **Core Insight:** Treating raw brainstorms, framework notes, and production invariants as identical markdown blobs guarantees context poisoning as a knowledge base scales.
- **Epistemic Ladder:** `raw` → `hypothesis` → `verified-local` → `battle-tested` → `graduated` (moved into deterministic code/lint) or `deprecated` (cold archive).
- **Knowledge Half-Lives:**
  * Rapidly changing SDK/LLM API notes: `90–180` days TTL.
  * Stack packs & workflows: `365` days TTL.
  * Fundamental DB/Security/UX laws & Taste DNA: `730–1095` days TTL.
- **Staleness Handling:** Expired nodes are never silently trusted; the Context Compiler tags them `[STALE]` so agents verify against live docs or source before acting.
