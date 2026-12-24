---
id: GLB-LES-004
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [react, typescript, vite, nextjs]
layers: [frontend-state, ui-ux]
triggers: ["src/features/**/*.tsx", "src/components/**/*.tsx", "shared/**/*.tsx"]
last_verified: 2026-12-24
ttl_days: 730
---

# Auto-Reset Stale Sub-Filters & Hide Empty 0-Item Toolbars

- **Root Cause:** Switching a parent category/group filter left a previously selected child sub-filter active even though the new group had 0 items matching that sub-filter, displaying a broken empty state and useless filter bar.
- **Prevention Rule:** Derive active sub-filter validity from current parent items and automatically reset stale sub-filters to `"all"` when the parent change empties the current selection; hide empty filter toolbars and section shells whenever the underlying collection has `0` items.
