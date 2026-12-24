# SpecOS ↔ SpecBrain Integration Guide

**Directory:** `docs/specos-integration.md`  
**Objective:** Connect L1 `SpecOS` (per-project living rules & maps) with L2 `SpecBrain` (cross-project engineering second brain). For Skill, deterministic hooks, and opt-in MCP setup, see [`hooks-and-adapters.md`](hooks-and-adapters.md).

---

## The L1 ↔ L2 Compounding Loop

`SpecOS` remains 100% standalone with zero dependency on `SpecBrain`. `SpecBrain` acts as the L2 compiler that seeds new L1 projects and absorbs promoted cross-project lessons:

1. **Birth of a New Project (L2 → L1 Compile-to-Project Pre-Immunization):**
   After scaffolding a project with `SpecOS/PROTOCOL.md`, compile matching global immunity cards straight into the project's L1 lessons:
   ```bash
   node /path/to/specbrain/engine/brain-cli.mjs seed-project /path/to/myproj_p --stacks ts-react-vite,sql
   ```
   This auto-shards into SpecOS-compliant `≤ 4 KB` files under `rules/lessons/global-preseeded/` (`INDEX.md` + `part-01.md..`, tagged `Scope: seeded:GLB-LES-NNN` with `Triggers`, `Tags`, `Prevention Rule`, and mechanical `Guard` regexes) so `SpecOS verify-lessons`, `verify-budgets`, and `verify-links` all pass natively.

2. **Pre-Implementation Pre-Mortem (Before Coding):**
   ```bash
   node /path/to/specbrain/engine/brain-cli.mjs premortem /path/to/myproj_p/PLAN.md
   ```

3. **Merged L1 + L2 Just-in-Time Context & Static Guard Check:**
   `brain-cli.mjs context --project <specos-dir>` consumes `SpecOS/tools/verify-specos.mjs context --json` directly (pulling L1 maps, 360° siblings, lessons & Working Set alerts with transparent Markdown fallback):
   ```bash
   node /path/to/specbrain/engine/brain-cli.mjs context \
     --mode code --project /path/to/myproj_p --files src/features/checkout/Checkout.tsx --budget 1800

   node /path/to/specbrain/engine/brain-cli.mjs guard --cwd /path/to/myproj_p/myproj --staged
   ```

4. **Bottom-Up Promotion (L1 → L2 Sanitized Immunity):**
   When a bug fixed in a SpecOS project turns out to be a reusable stack/viewport/DB/deploy trap, promote it cleanly into `02-global-immunity/`:
   ```bash
   node /path/to/specbrain/engine/brain-cli.mjs promote \
     /path/to/myproj_p/rules/lessons/ui-ux-and-viewports.md \
     --id LES-001 --category ui-ux-viewports --stack react,css,mobile
   ```
   `sanitizer.mjs` hard-blocks promotion if any secret, private URL, non-example email, or project-specific forbidden term is present.

5. **Optional Git `pre-commit` Reflex Chaining:**
   Chain `engine/brain-hook.mjs pre-commit` after your SpecOS `verify-specos.mjs` check in `.git/hooks/pre-commit` (see [`hooks-and-adapters.md`](hooks-and-adapters.md)).
