---
id: GLB-LES-010
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [sql, php, python, nodejs]
layers: [database, migrations]
triggers: ["**/migrations/**", "**/db/**", "**/*.sql", "**/models/**"]
last_verified: 2026-12-24
ttl_days: 730
---

# Strict SQL Mode Defaults, Reversible Migrations & Schema Parity

- **Root Cause:** Omitting `NOT NULL` timestamp/default columns caused production strict-SQL `INSERT` failures that did not surface in permissive local dev; untracked DDL drifted from declarative schema definitions.
- **Prevention Rule:** Explicitly populate all `NOT NULL` columns (`created_at`/`updated_at` or `timecreated`/`timemodified`) on inserts; ship every migration as a versioned pair (`upgrade` + `downgrade` / `_down.sql`), verify declarative schema parity in CI, and record applied migrations in a durable ledger table.
