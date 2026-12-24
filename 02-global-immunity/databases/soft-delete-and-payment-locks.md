---
id: GLB-LES-012
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [sql, php, python, nodejs]
layers: [database, backend-api, billing]
triggers: ["**/billing/**", "**/payments/**", "**/subscriptions/**", "**/orders/**"]
last_verified: 2026-12-24
ttl_days: 730
---

# Soft-Delete Auditable Entities & Lock Settled Financial Records

- **Root Cause:** Hard-deleting cancelled sessions/orders erased dispute history; allowing retroactive price or schedule edits on already-paid items caused accounting discrepancies.
- **Prevention Rule:** Model cancellations and retirements as soft-deletes (`status = 'cancelled'` / `deleted_at`) rather than `DELETE FROM`; enforce server-side immutability locks on paid/settled records against price, duration, or cancellation edits unless transitioning through an explicit refund/reversal state with optimistic concurrency (CAS).
