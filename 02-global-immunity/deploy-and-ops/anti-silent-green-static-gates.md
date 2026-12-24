---
id: GLB-LES-015
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [any]
layers: [gates, modularity, refactoring]
triggers: ["scripts/**", "tools/**", "**/hooks/**"]
last_verified: 2026-12-24
ttl_days: 730
---

# Eliminate Silent-Green Static Gates & Broken Relative Roots After Splitting Monoliths

- **Root Cause:** Refactoring a 2,000-line view into a 2-line re-export shim left static security/contract gates scanning only the 2-line shim — passing vacuously while real bugs hid in the split subdirectory; moving scripts into `scripts/tools/*` broke relative `dirname(__DIR__, N)` root lookups.
- **Prevention Rule:** Update static gates to scan the full refactored directory tree (`readTreeSources`), update moved script relative root depths and git hook paths in the same turn, and verify related-gate regex patterns match active suite labels with `0` unmatched entries.
