---
id: PLAY-PREMORTEM-001
type: playbook
epistemic: battle-tested
authority: strong-default
stacks: [any]
layers: [architecture, plan]
triggers: []
last_verified: 2026-12-24
ttl_days: 365
---

# Playbook: Pre-Mortem Design Review Before Coding

1. **Run Automated Red-Team:** Execute `node engine/brain-cli.mjs premortem /path/to/PLAN.md` to detect missing Taste DNA safeguards (`@shared`, AuthZ/IDOR, rate-limiting, privacy erasure, deploy-window shields, modularity budgets).
2. **Audit Irreversible Tier-3 Forks:** Resolve tenancy isolation, soft-delete vs. hard-delete policy, database engine, and irreversible high-risk approval flows *before* writing code.
3. **Seed L1 Immunity Early:** Run `node engine/brain-cli.mjs seed-project <specos-dir>` so every newly scaffolded SpecOS repo starts pre-immunized with battle-tested stack guards.
4. **Confirm Bottom-Up Sequence:** Verify Milestone 1 starts with schema migrations + contract tests before UI construction.
