---
id: GLB-LES-006
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [react, typescript, vite, nextjs]
layers: [modularity, frontend-state, shared]
triggers: ["src/views/*.tsx", "src/pages/*.tsx", "shared/**"]
last_verified: 2026-12-24
ttl_days: 730
---

# Enforce Thin Route Shims & Unidirectional `@shared` Core

- **Root Cause:** Accumulating business logic in route entry files grew views past 2,000 lines; copy-pasting shared utilities between landing and SPA apps created silent logic drift.
- **Prevention Rule:** Keep route files (`views/*.tsx`, `pages/*.tsx`) as thin `≤ 150L` shims re-exporting from `features/<domain>/` with 100% export parity; keep multi-surface logic and tokens strictly in `shared/` (`@shared`) with zero imports from application surfaces.
