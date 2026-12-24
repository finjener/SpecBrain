---
id: KNW-SYS-002
type: concept
epistemic: battle-tested
authority: guidance
stacks: [sql, nodejs, python, php]
layers: [architecture, security, database]
triggers: []
last_verified: 2026-12-24
ttl_days: 1095
---

# Multi-Tenancy Isolation & Query-Level AuthZ Trade-Offs

- **Shared DB + `tenant_id` Column:** Best cost efficiency and migration speed for SaaS MVPs; requires strict query-level `WHERE id = :id AND tenant_id = :tenantId` (or PostgreSQL RLS) on every access path to prevent cross-tenant IDOR.
- **Schema-per-Tenant:** Stronger logical isolation and easier per-tenant backups, at the cost of migration fan-out complexity across hundreds of schemas.
- **Database-per-Tenant:** Maximum regulatory isolation for enterprise contracts; requires automated provisioning and connection-pool orchestration.
- **Invariant:** UI visibility toggles are NEVER an authorization boundary; enforce role, assignment, and tenant ownership predicates inside server queries and assert `403` in automated contract tests.
