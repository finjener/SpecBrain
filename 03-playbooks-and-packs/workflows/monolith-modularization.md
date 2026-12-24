---
id: PLAY-MOD-001
type: playbook
epistemic: battle-tested
authority: strong-default
stacks: [any]
layers: [modularity, refactoring]
triggers: []
last_verified: 2026-12-25
ttl_days: 365
---

# Playbook: Meaningful `Leaf → Branch` Growth & Monolith Modularization

## A. Live Feature Growth (`Leaf → Branch`, Day-to-Day)
1. **Check Scope Before Coding:** Run `brain-cli.mjs scope-budget --cwd <repo> --files <targets>` to confirm the task stays within the LLM working set (`≤10` files / `≤2,500L` / `≤15K` code tokens). If exceeded, follow the Auto-Decompose slice plan.
2. **Respect Natural Seams (Anti-Lasagna):** When a file passes soft cap (`250L`) with mixed concerns (`types` + `validation` + `io` + `ui`), convert `foo.ts` into `foo/{index.ts, types.ts, logic.ts, io.ts}` keeping `foo/index.ts` (`≤40L`) as the sole public facade so callers never read internal files.
3. **Waive Cohesive Exceptions:** If a file is a single cohesive state machine or protocol parser where splitting worsens clarity, keep it intact with `// specbrain-waiver: <reason>` in the top 25 lines.

## B. Large Monolith Modularization (Zero-Breakage)
1. **Snapshot & Parity Lock:** Capture public exports, bundle/CSS hashes, or API response snapshots first.
2. **Deduplicate First (`@shared`):** Consolidate cross-surface duplicates into `shared/` and rebuild all surfaces.
3. **Extract & Leave Thin Shim:** Move internals into `features/<domain>/` (`≤350L`, `≤12` files/dir); keep legacy entrypoints as thin shims (`≤150L`) with 100% export parity.
4. **Re-Wire Static Gates & Ratchet:** Update static gates to scan directory trees (`readTreeSources`), update living maps, and prune superseded specs in the same turn.
