---
id: GLB-LES-003
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [react, vite, nextjs, mobile, css]
layers: [ui-ux, mobile, tablet, a11y, modal]
triggers: ["**/*.tsx", "**/*.jsx", "**/*.css"]
last_verified: 2026-12-24
ttl_days: 730
---

# Mobile Input Zoom, Dual File Pickers, Top-Layer Modals & Touch Fallbacks

- **Root Cause:** Inputs below `16px` trigger iOS Safari auto-zoom; `<input capture>` alone locks mobile users out of selecting existing gallery photos; nested modals clip behind overflow wrappers; fullscreen buttons break on mobile browsers lacking the Fullscreen API.
- **Prevention Rule:** Keep form inputs `≥ 16px` and tap targets `≥ 44px`; always pair any `capture` camera input with a non-`capture` gallery input; render modals via `<dialog>.showModal()` or `createPortal(..., document.body)` with `overscroll-behavior: contain`; provide a viewport-expansion fallback whenever the Fullscreen API is unavailable.
