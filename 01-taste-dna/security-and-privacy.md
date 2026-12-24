---
id: DNA-SEC-001
type: taste
epistemic: battle-tested
authority: hard-rule
stacks: [any]
layers: [security, privacy, backend, database]
triggers: []
last_verified: 2026-12-24
ttl_days: 1095
---

# Security, AuthZ & Data Privacy DNA

- **Object-Level AuthZ (BOLA/IDOR Shield):** Enforce user ownership and tenant isolation directly at the database query layer on every read and write endpoint; never rely on UI hiding alone.
- **Fail-Closed Rate Limiting:** Protect every public, auth, upload, and mutation endpoint with atomic lock-backed fail-closed throttling calibrated above legitimate batch bursts, returning `429` + `Retry-After`.
- **Single-User Privacy Erasure & Financial Immutability:** Privacy/GDPR/KVKK deletion must cleanly remove/anonymize ONLY the target user's records while preserving all other users' rows and leaving immutable financial/audit ledgers intact.
- **Zero Secret Leakage:** Never commit `.env` credentials, private keys, or live dumps; never ship answer keys, internal IDs, or server secrets into client bundles.
- **Reversible Schema Discipline:** Never run ad-hoc DDL against production; ship paired upgrade + downgrade migrations with schema parity verification.
