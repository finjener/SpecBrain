---
id: GLB-LES-008
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [php, python, nodejs, nextjs]
layers: [security, rate-limit, backend-api]
triggers: ["**/api/**", "**/external/**", "**/routes/**", "**/*upload*"]
last_verified: 2026-12-24
ttl_days: 730
---

# Use Fail-Closed Lock-Backed Rate Limiting & Calibrate Batch Quotas

- **Root Cause:** Volatile in-memory caches silently failed open across worker restarts or shared hosting; setting an upload limit (`20 / 10m`) below a legitimate multi-photo workflow (`12 × 2 = 24`) falsely blocked real users with opaque `429` errors.
- **Prevention Rule:** Guard every public, auth, upload, and mutation endpoint with atomic lock-backed fail-closed throttling (dual session + IP layer for guest routes), calibrate window quotas to `≥ 2×` legitimate single-workflow burst capacity, and always include `retry_after` in `429` payloads and `Retry-After` headers.
