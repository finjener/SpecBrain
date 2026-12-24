---
id: GLB-LES-005
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [react, typescript, vite, nextjs]
layers: [frontend-state, async-race, security]
triggers: ["src/features/**/*.tsx", "src/features/**/*.ts", "src/hooks/**/*.ts"]
last_verified: 2026-12-24
ttl_days: 730
---

# Guard Async List Fetches Against Stale Scope Races & Remount on Context Switch

- **Root Cause:** Switching an active tenant, workspace, or dependent user profile while an earlier fetch was in-flight caused the delayed previous response to overwrite the newly selected entity's UI state.
- **Prevention Rule:** Wait for parent scope resolution before firing child-scoped API calls, key sub-trees with `key={scopeId}` on entity switches to force clean remounts, and tag async list fetches with monotonic request IDs or abort controllers so stale responses are discarded.
