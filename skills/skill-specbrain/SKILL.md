---
name: specbrain
description: SpecBrain — Cross-Project Engineering Second Brain, Context Compiler & Mistake Immunity Hub. Use via zero-dep CLI before planning/coding/reviewing to run pre-mortems, compile token-budgeted L1+L2 context, check static guards, propose sanitized lessons, or seed SpecOS projects.
---

# SpecBrain Skill (Tier 1 Primary Interface)

Connect any AI coding session to the L2 Engineering Second Brain (`SpecBrain`) with **zero idle token tax** using the zero-dependency CLI (`engine/brain-cli.mjs`). Complement with deterministic reflexes (`engine/brain-hook.mjs`) for automatic `pre-edit` and `pre-commit` protection.

## Primary CLI Workflow (Default for Shell-Capable Agents)
* **Before Planning / Architecture:** Run `node engine/brain-cli.mjs premortem <PLAN.md>` to red-team against Taste DNA, unbounded working-set scopes, and stack traps.
* **Before Multi-File Edits (Working Set Ceiling):** Run `node engine/brain-cli.mjs scope-budget --cwd <repo> --files <paths>` to check 3-axis modularity (`Leaf → Branch` seams, waivers, local fan-out) and slice tasks exceeding `10` files / `15K` code tokens.
* **Before Coding / Debugging / Reviewing:** Run `node engine/brain-cli.mjs context --mode code|debug|review --stack <csv> --files <paths> [--project <specos-dir>] --budget 1800` to inject only matched L1 + L2 rules within budget.
* **Before Commit (Static Guard Gate):** Run `node engine/brain-cli.mjs guard --cwd <repo> --staged` (or chain `engine/brain-hook.mjs pre-commit`).
* **After Fixing a Reusable Bug:** Capture into quarantine first via `node engine/brain-cli.mjs capture --bucket proposals --title "..." --body "..."`, then review and promote via `node engine/brain-cli.mjs promote`.
* **New SpecOS Project:** Pre-immunize on day one via `node engine/brain-cli.mjs seed-project <specos-dir> --stacks <csv>`.
* **Sleep Metabolism:** Run `node engine/brain-cli.mjs doctor --prune` and `verify` periodically.

## Recommended 3-Line Global Rule Anchor (~45 Tokens)
Drop into your global `AGENTS.md` / user rules so agents trigger this skill reliably:
```markdown
- **SpecBrain (L2):** Before major `PLAN.md`/architecture, run `brain-cli.mjs premortem <plan>`.
- Before risky UI/DB/auth/deploy edits, run `brain-cli.mjs context --mode code --files <paths> --budget 1800`.
- After fixing a reusable cross-project bug, capture to `06-quarantine-inbox/proposals/` via `brain-cli.mjs capture`.
```

## Opt-in MCP Fallback (Shell-Less or Write-Gated Swarms Only)
If running without shell access (e.g., Claude Desktop) or inside a write-gated sandboxed swarm, use the opt-in MCP adapter tools (`brain_premortem`, `brain_context`, `brain_search`, `brain_propose`, `brain_doctor`, `brain_list_immunity`). See [`docs/hooks-and-adapters.md`](../../docs/hooks-and-adapters.md).

## Safety Invariants
1. **Write-Gated Quarantine:** Never edit `01-taste-dna/` through `04-knowledge-graph/` directly during autonomous subagent turns; always propose into `06-quarantine-inbox/proposals/` first.
2. **Quarantine Isolation:** Never inject `06-quarantine-inbox/` files into `code`, `debug`, or `review` context.
3. **Zero Secret / Domain Leakage:** Every promoted card must pass `sanitizer.mjs` cleanly.
