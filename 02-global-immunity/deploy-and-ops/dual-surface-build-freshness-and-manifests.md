---
id: GLB-LES-014
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [vite, react, nextjs, php]
layers: [build, deploy, perf]
triggers: ["shared/**", "vite.config.*", "**/deploy*", "**/index.php"]
last_verified: 2026-12-24
ttl_days: 730
---

# Enforce Multi-Surface Build Freshness, Absolute Manifest Resolution & Cold-Cache Visibility

- **Root Cause:** Deploying after rebuilding only one of two apps left stale `@shared` code live on the second surface; resolving Vite manifests via relative `__DIR__` broke across hosting symlinks; unexpected cold-cache SCSS/JS rebuild delays after cache purges looked like outages.
- **Prevention Rule:** Rebuild ALL surfaces consuming `@shared` and verify `output mtime >= newest(src, shared)` before deploy; resolve build manifests from an explicit absolute app root (never `__DIR__`); warm critical assets or explicitly notify operators of expected cold-cache latency after cache purges.
