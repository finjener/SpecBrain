---
id: GLB-LES-009
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [php, python, nodejs, typescript, react]
layers: [security, backend-api, roles]
triggers: ["**/api/**", "**/external/**", "**/services/**", "**/games/**"]
last_verified: 2026-12-24
ttl_days: 730
---

# Server-Authoritative Validation, Replay Tickets & Object-Level AuthZ

- **Root Cause:** Shipping quiz/assessment answer keys in client bundles or trusting client-submitted totals enabled trivial spoofing; omitting query-level ownership checks exposed cross-user records (BOLA/IDOR) even when UI buttons were hidden.
- **Prevention Rule:** Never include answer keys or trust client-computed scores; issue short-lived signed attempt tickets bound to `(user, resource, payload hash)` with replay protection; enforce role + ownership predicates directly in every server query and restrict read-only/staff preview roles from mutating competitive state.
