---
id: DNA-UX-001
type: taste
epistemic: battle-tested
authority: hard-rule
stacks: [react, vite, nextjs, css, mobile]
layers: [ui-ux, mobile, tablet, desktop, a11y]
triggers: []
last_verified: 2026-12-24
ttl_days: 1095
---

# UI/UX & Multi-Viewport Craftsmanship DNA

- **Zero Horizontal Overflow (`320px–1440px`):** Measure real rendered layouts (`scrollWidth <= innerWidth + 1`) across mobile, tablet, and desktop; never trust CSS source alone as proof.
- **Visual Breathing Room & Optical Alignment:** Preserve generous top/bottom chrome padding below sticky navbars, reserve explicit scrollbar gutters so scrollbars never overlap content, and align uppercase pills optically.
- **Touch & Mobile First-Class:** Enforce `≥ 44px` tap targets, `≥ 16px` form inputs (preventing iOS Safari auto-zoom), and responsive touch controls without blocking mobile users behind desktop-only interactions.
- **Top-Layer Modal Integrity:** Render dialogs in the browser Top Layer (`<dialog>.showModal()`) or `document.body` portals with `overscroll-behavior: contain`; never clip modals inside overflow containers.
- **Zero Internal Jargon in User Copy:** End-user text must never leak CMS, ORM, backend framework, or internal infrastructure names.
