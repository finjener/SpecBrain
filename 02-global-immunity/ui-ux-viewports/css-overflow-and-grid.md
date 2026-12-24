---
id: GLB-LES-001
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [react, vite, nextjs, css, mobile]
layers: [ui-ux, mobile, tablet, desktop]
triggers: ["**/*.tsx", "**/*.css", "**/*.scss"]
last_verified: 2026-12-24
ttl_days: 730
---

# Prevent Multi-Column Grid Overflow & Scrollbar Content Overlap

- **Root Cause:** Flex/grid children without `min-width: 0` expanded past 2-column grid tracks, causing right-hand card collision and horizontal overflow on narrow viewports; scrollable drawers without reserved gutter space clipped list items under classic/overlay scrollbars.
- **Prevention Rule:** Enforce `min-width: 0` on multi-column grid/flex panels, reserve explicit scrollbar gutter space (`16px` end padding or `scrollbar-gutter: stable`), enforce sticky-chrome breathing padding (`16–24px` top, `32–48px` bottom), and verify `scrollWidth <= innerWidth + 1` across `320px/375px/768px/1440px`.
