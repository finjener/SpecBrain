---
id: GLB-LES-011
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [sql, php, python, nodejs]
layers: [privacy, database, security]
triggers: ["**/privacy/**", "**/ledger/**", "**/erasure*", "**/gdpr*"]
last_verified: 2026-12-24
ttl_days: 730
---

# Preserve Neighbor Records During Single-User Privacy Erasure & Protect Financial Ledgers

- **Root Cause:** A naive rewrite loop during single-user JSONL/log privacy erasure truncated or dropped records belonging to OTHER users in the same log file, creating a P0 data-loss defect; mixing operational logs with billing records risked erasing statutory financial audit trails.
- **Prevention Rule:** Test single-user GDPR/KVKK erasure with multi-user synthetic fixtures asserting `0` impact on unrelated users' rows; isolate operational audit logs from immutable financial/billing ledgers so privacy scrubbing never mutates financial records.
