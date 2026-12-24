---
id: GLB-LES-002
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [css, react, vite, nextjs]
layers: [ui-ux, css, mobile, desktop]
triggers: ["**/*.css", "**/*.scss"]
last_verified: 2026-12-24
ttl_days: 730
guard:
  mode: forbid
  regex: ":has\\([^)\\n{};]*:has\\("
---

# Forbid Nested CSS `:has()`, Fix Optical Pill Centering & Lone-Card Stretch

- **Root Cause:** Browsers invalidate nested `:has(... :has(...))` selectors, silently dropping entire style blocks; fixed-height uppercase pills shift glyphs upward due to font descender metrics; single items inside multi-column CSS grids stretch awkwardly.
- **Prevention Rule:** Never write nested `:has(... :has(...))` selectors; style uppercase pills with `display: inline-flex; line-height: 1;` plus `@supports (text-box-trim: trim-both) { text-box-trim: trim-both; text-box-edge: cap alphabetic; }`; use `justify-items: start` on grids and switch 1-card grids to a balanced `.is-single` layout.
