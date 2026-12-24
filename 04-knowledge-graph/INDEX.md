# Verified Knowledge Graph (`04-knowledge-graph/INDEX.md`)

> Distilled technical mental models and architecture trade-offs (`≤ 4 KB` per node). Every card carries `last_verified` + `ttl_days` so stale framework assumptions are flagged automatically.

## Systems Design (`systems-design/`)
* [`epistemic-memory-and-ttl.md`](systems-design/epistemic-memory-and-ttl.md) — Epistemic authority hierarchy, knowledge half-lives, and memory metabolism
* [`multi-tenancy-and-authz-patterns.md`](systems-design/multi-tenancy-and-authz-patterns.md) — Tenancy isolation trade-offs and query-level BOLA/IDOR enforcement

## AI Engineering (`ai-engineering/`)
* [`context-compiler-design.md`](ai-engineering/context-compiler-design.md) — Why deterministic routing + token-budgeted packing beats blind vector RAG
* [`write-gated-swarm-memory.md`](ai-engineering/write-gated-swarm-memory.md) — Read-many, write-gated proposal queues to prevent swarm memory poisoning
