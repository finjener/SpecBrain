---
id: GLB-LES-016
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [any]
layers: [architecture, modularity]
triggers: ["**/index.*", "src/features/**/*", "src/services/**/*"]
last_verified: 2026-12-25
ttl_days: 730
---

# Prevent God-Modules, Artificial Lasagna Splits & Unbounded LLM Working Sets

- **Root Cause:** Appending new features onto 400+ line mixed-concern files or editing 15+ tightly coupled files in a single LLM turn causes silent regressions and lost-in-the-middle errors; conversely, blind line-limit splits (`part1`/`part2`) increase cross-file hop tax without hiding complexity.
- **Prevention Rule:** Keep app modules `≤350L` (`250L` soft seam trigger) and local imports `≤12` by branching mixed concerns (`types`/`validation`/`io`/`ui`) behind a thin public `index.*` facade (`Leaf → Branch`), waive genuinely cohesive files via `// specbrain-waiver: <reason>`, and slice any multi-file task exceeding `10` files or `15K` code tokens into independent phases (`brain-cli.mjs scope-budget`).
