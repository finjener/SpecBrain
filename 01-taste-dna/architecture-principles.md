---
id: DNA-ARCH-001
type: taste
epistemic: battle-tested
authority: hard-rule
stacks: [any]
layers: [architecture, modularity]
triggers: []
last_verified: 2026-12-25
ttl_days: 1095
---

# Architecture & Meaningful 3-Axis Modularity DNA

- **Rule of 3 & Anti-Lasagna:** Extract shared abstractions only for 2+ real reuses or natural responsibility boundaries. Never perform artificial `part1`/`part2` splits that raise cross-file hop cost without hiding complexity.
- **Axis 1 — Layer-Aware Node Caps & `Leaf → Branch` Growth:** Enforce soft/hard budgets by role (`250L/350L` app code, `200L/250L` engine/CLI, `320L/400L` CSS, `450L/600L` tests, `≤4–6 KB` meta-docs; exempt migrations/locks/generated). When a file grows past soft cap with mixed concerns (`types`, `validation`, `io`, `ui`), branch into `<name>/{index.*, ...}` behind a thin public facade (`≤40L`). For genuinely cohesive exceptions, add a justified 1-line `specbrain-waiver: <reason>` instead of artificial splitting.
- **Axis 2 — Coupling & Folder Density Cap:** Keep every folder `≤12` direct files, keep local relative fan-out `≤12` imports per module, and import sibling features only through their public barrel (`index.*`).
- **Axis 3 — LLM Task Working Set Ceiling:** Bound a single coding turn to `≤10` source files / `≤2,500` lines / `≤15,000` code tokens (plus `≤2,000` rule tokens). If a task exceeds this ceiling (`brain-cli.mjs scope-budget`), slice it into independent domain phases before editing.
- **Zero-Dependency Tooling & `@shared` Core:** Keep governance tools stdlib-only; share cross-surface logic through one unidirectional `@shared` core; keep `<repo>/` pure source outside `<proj>_p/`.
