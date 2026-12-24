# SpecBrain

**A modular, zero-dependency Engineering Second Brain, Context Compiler, and Cross-Project Mistake Immunity Hub for AI & Agentic Software Engineering.**

---

## What is SpecBrain?

When building multiple projects with AI coding assistants (Claude Code, Cursor, Windsurf, Antigravity, Codex), engineering knowledge usually breaks down in two ways:

* **Passive Note Graveyards:** Notes piled into Obsidian or Notion go stale, mix unverified brainstorms with hard production invariants, and poison LLM prompts when dumped through naive RAG.
* **Single-Repo Amnesia:** Even with strong per-project rules like [`SpecOS`](https://github.com/finjener/SpecOS), hard-won production lessons (CSS layout traps, async races, DB lock bugs, deploy pitfalls) stay trapped inside Project 1 and get repeated all over again in Project 2.

**SpecBrain solves cross-project memory structurally — with zero idle token tax.**

* **L1 (`SpecOS`):** Keeps *one repository* 1:1 alive with its code (`maps/`, 360° `sibling-pairs`, `contracts/`, project `rules/lessons/`).
* **L2 (`SpecBrain`):** Compounds engineering intelligence *across every project you build* — distilling your Taste DNA, sanitized cross-project mistake immunity (`GLB-LES-*` + mechanical `Guard` regexes), reusable stack playbooks, and TTL-tracked technical mental models behind a **Hexagonal Core** with **Skill + CLI as the default**, **Zero-Noise deterministic hooks**, and **local stdio MCP strictly opt-in**.

---

## SpecBrain Architecture

```mermaid
flowchart TD
    subgraph Access ["3 Access Tiers: Zero Idle Token Tax"]
        Tier1["Tier 1 Default: Agent Skill SKILL.md + CLI + 3-Line Global Rule Anchor"]
        Tier2["Tier 2 Reflex: brain-hook.mjs pre-edit, session-start, pre-commit"]
        Tier3["Tier 3 Opt-in Adapter: brain-mcp.mjs for Shell-less or Write-Gated Swarms"]
    end

    subgraph Engine ["SpecBrain Zero-Dependency Core Engine: engine/lib/*.mjs"]
        Compiler["4-Stage Context Compiler: Mode, Globs, Stacks, BM25/FTS5, Token Budget"]
        Scope["3-Axis Scope & Working Set Analyzer: Layer Caps, Waivers, Fan-Out, Auto-Slice"]
        Guards["Static Guard & Sanitizer Gate: Mechanical GLB-LES Regex & Secret Blocker"]
        PreMortem["Pre-Mortem Red-Team Engine: Plan vs Taste DNA, Working Set & Traps"]
        Bridge["SpecOS L1 <-> L2 Bridge: <=4KB Auto-Sharded Seed & Sanitized Promote"]
        Cache["Disposable Cache & Hygiene: mtime index.json, node:sqlite FTS5, Dedup & Doctor"]
    end

    subgraph Memory ["Fractal L2 Second Brain: <=4KB Cards and <=12 Files per Folder"]
        Taste["01-taste-dna: Architecture, UI/UX, Security, AI Collaboration"]
        Immunity["02-global-immunity: Sanitized GLB-LES Cards and Mechanical Guards"]
        Playbooks["03-playbooks-and-packs: Stack Packs and Engineering Workflows"]
        Knowledge["04-knowledge-graph: Verified Mental Models with Explicit TTL"]
        Quarantine["06-quarantine-inbox: Write-Gated Proposals, Ideas, Research Clips"]
        Archive["07-cold-archive: Graduated, Superseded, and Deprecated Cards"]
    end

    subgraph ProjectL1 ["L1 SpecOS Project Repositories"]
        SpecOS["Project SpecOS: Maps, 360 Siblings, Contracts, Project Lessons"]
    end

    Tier1 --> Compiler
    Tier1 --> Scope
    Tier1 --> PreMortem
    Tier1 --> Bridge
    Tier1 --> Guards
    Tier2 -->|"Zero-Noise Glob & Monolith Match"| Compiler
    Tier2 -->|"Fail-Closed Git Gate"| Guards
    Tier3 -.->|"Read-Many Tools"| Compiler
    Tier3 -.->|"Write-Gated brain_propose"| Quarantine

    Cache <--> Memory
    Compiler <--> Cache
    Guards --> Immunity
    PreMortem --> Taste
    PreMortem --> Immunity
    Bridge -->|"seed-project <=4KB Shards"| SpecOS
    SpecOS -.->|"context --json & promote"| Compiler
    SpecOS -.->|"promote + Sanitizer"| Bridge
    Quarantine -.->|"Reviewed promote"| Bridge
    Bridge --> Immunity
    Cache -.->|"doctor --prune"| Archive
```

---

## Core Architectural Pillars

### 1. Epistemic Separation & Write-Gated Quarantine
Every card declares `type`, `epistemic` (`raw | hypothesis | verified-local | battle-tested | graduated | deprecated`), and `authority` (`hard-rule | strong-default | guidance | brainstorm`). `06-quarantine-inbox/` is **strictly blocked** from `code`, `debug`, and `review` compilation so unverified ideas or autonomous subagent proposals never poison coding sessions.

### 2. Hexagonal 3-Tier Access (Skill + Hooks Default, MCP Opt-in)
* **Tier 1 (Default — Zero Idle Tax):** [`skills/skill-specbrain/SKILL.md`](skills/skill-specbrain/SKILL.md) + `engine/brain-cli.mjs` + optional 3-line Global Rule Anchor (~45 tokens). Works in Antigravity, Claude Code, Cursor, Codex, Windsurf, terminals, and CI.
* **Tier 2 (Deterministic Reflex):** `engine/brain-hook.mjs` runs `pre-edit`, `session-start`, and `pre-commit` in `<50ms` with the **Zero-Noise Law** (`0` matches = `0` bytes stdout, fail-open for editor hooks, fail-closed for mechanical `pre-commit` guards).
* **Tier 3 (Opt-in MCP Adapter):** `engine/brain-mcp.mjs` stays disabled in shell-capable coding IDEs to avoid idle schema tax; enable it only for shell-less GUI clients (e.g., Claude Desktop) or write-gated sandboxed swarms (`brain_propose` writes strictly into quarantine).

### 3. Meaningful 3-Axis Modularity & LLM Working Set Ceiling
`brain-cli.mjs scope-budget` enforces practical modularity without artificial "lasagna code" splitting:
* **Layer-Aware Caps & Inline Waivers:** Soft/hard budgets by role (`250L/350L` app code, `200L/250L` engine/CLI, `320L/400L` CSS, `450L/600L` tests; migrations/locks/generated exempt) plus 1-line justified `// specbrain-waiver: <reason>` (and `specos-waiver:`).
* **Coupling & `Leaf → Branch` Seams:** Tracks local relative import fan-out (`≤ 12`) and suggests natural `Leaf → Branch` facades (`<name>/index.*`) only when mixed concerns appear.
* **LLM Working Set Ceiling:** Flags tasks exceeding `≤ 10` files / `≤ 2,500` lines / `≤ 15K` code tokens (including 1st-hop local imports) and generates a domain-sliced **Auto-Decompose** plan.

### 4. Incremental Cache, Built-in FTS5 & Anti-Bloat Metabolism
* **Constant $O(1)$ Context Budget:** `context --budget 1800` never bloats prompts regardless of brain size; overflow cards degrade to 1-line lazy pointers.
* **Disposable `.specbrain-cache/`:** Incremental `mtimeMs + size` `index.json` (live TTL recomputation, atomic fail-open writes) plus built-in synchronous `node:sqlite` FTS5 on Node `22.5+` (transparent JS BM25 fallback on Node `18–22.4`) — verified at `1,030` cards (`37 ms` warm context, `6.3 ms` FTS5 query).
* **Anti-Bloat Doctor:** `doctor --prune` enforces `≤ 4 KB` cards, `≤ 12` files/dir, `≤ 250L` engine modules, bounded near-duplicate `[DEDUP]`, trigger `[GLOB-CROWD]`, `[QUARANTINE-AGING]`, and cold-archive rotation into `07-cold-archive/`.

### 5. Sanitized L1 (`SpecOS`) ↔ L2 (`SpecBrain`) Compound Loop
* `sanitizer.mjs` hard-blocks secrets, private keys, internal URLs, real emails, and machine-private forbidden terms (configured via gitignored `specbrain.local.json` or `SPECBRAIN_FORBIDDEN_TERMS`).
* `seed-project` auto-shards matching `GLB-LES-*` cards into `≤ 4 KB` files under `rules/lessons/global-preseeded/` for new `SpecOS` projects; `context --project` consumes `SpecOS verify-specos.mjs context --json` directly (with Markdown fallback).

---

## When Should You Use SpecBrain?

* **Skip for:** One-off weekend scripts where you don't care about carrying lessons forward.
* **Ideal for:** Engineers and teams building 2+ real products with AI coding agents who want Taste DNA, mistake immunity, pre-mortem reviews, and working-set discipline to compound across every repository.
* **Paired with [`SpecOS`](https://github.com/finjener/SpecOS):** Use `SpecOS` as each repo's standalone L1 operating system and `SpecBrain` as your cross-project L2 memory hub.

---

## Quick Start

1. Clone `SpecBrain` and activate it globally across your AI tools in one command (auto-wires Antigravity, Claude Code & Codex CLI skills, global rules, and deterministic lifecycle hooks):
   ```bash
   node engine/brain-cli.mjs verify
   node engine/brain-cli.mjs install
   node engine/brain-cli.mjs status
   ```
2. *(Optional)* Add machine-private project names or local repo paths in gitignored `~/.agents/specbrain/specbrain.local.json`:
   ```json
   {
     "sanitizer": { "forbiddenTerms": ["my-private-client"] },
     "projects": ["/path/to/my-specos-project"]
   }
   ```
3. Run daily Tier 1 workflows (or attach Tier 2 hooks / Tier 3 MCP — see [`docs/hooks-and-adapters.md`](docs/hooks-and-adapters.md)):
   ```bash
   node engine/brain-cli.mjs premortem /path/to/PLAN.md
   node engine/brain-cli.mjs scope-budget --cwd /path/to/repo --files src/features/cart/Cart.tsx
   node engine/brain-cli.mjs context --mode code --stack react,css --files src/features/cart/Cart.tsx --budget 1800
   node engine/brain-cli.mjs guard --cwd /path/to/repo --staged
   node engine/brain-cli.mjs seed-project /path/to/specos-project --stacks ts-react-vite --dry-run
   node engine/brain-cli.mjs doctor --prune
   ```

---

## Core CLI & Hook Workflows

| Command | Tier | What It Does |
|---|:---:|---|
| `brain-cli.mjs context` | Tier 1 | Compiles token-budgeted L1 + L2 context (`code`, `plan`, `debug`, `review`; quarantine excluded). |
| `brain-cli.mjs premortem` | Tier 1 | Red-teams `PLAN.md` / PRD against Taste DNA, working-set scope, and global traps. |
| `brain-cli.mjs scope-budget` | Tier 1 | Checks 3-axis code modularity, waivers, local fan-out, `Leaf → Branch` seams & Auto-Decompose. |
| `brain-cli.mjs guard` | Tier 1 | Runs deterministic comment-stripped `GLB-LES-*` `forbid`/`require` regex guards on target/staged files. |
| `brain-cli.mjs search` | Tier 1 | Local weighted BM25 / built-in `node:sqlite` FTS5 (`--fts5` or auto `≥ 100` cards) search. |
| `brain-cli.mjs capture` / `promote` | Tier 1 | Captures to quarantine (`06-quarantine-inbox/`) and promotes sanitized cards into `02-global-immunity/`. |
| `brain-cli.mjs seed-project` | Tier 1 | Pre-immunizes a `SpecOS` project with auto-sharded `≤ 4 KB` `global-preseeded/` lessons. |
| `brain-cli.mjs install` / `status` / `uninstall` | Tier 1+2 | One-command global install auto-wiring skills, rules & hooks across Antigravity, Claude Code & Codex CLI. |
| `brain-cli.mjs index` / `doctor` / `verify` | Tier 1 | Manages `.specbrain-cache/` and runs full link, budget, schema, dedup, glob & sanitizer audits. |
| `brain-hook.mjs` (`session-start`, `pre-invocation`, `pre-edit`, `pre-tool-commit`, `pre-commit`) | Tier 2 | Zero-Noise (`0`-byte / `{}` on no-match) deterministic Antigravity, Claude Code & Git reflex adapter. |
| `brain-mcp.mjs` | Tier 3 | Opt-in local stdio MCP server (`6` tools, write-gated `brain_propose`) for shell-less/sandboxed clients. |

---

## Zero Runtime Dependency

SpecBrain adds **zero npm packages and zero external servers**:
* All memory artifacts are plain Markdown (`.md`) with strict YAML frontmatter and JSON config.
* `engine/` uses only Node.js built-ins (`node:fs`, `node:path`, `node:crypto`, `node:child_process`, `node:readline`, and optional `node:sqlite` on Node `22.5+` with automatic JS BM25 fallback).

---

## Repository Structure

```text
SpecBrain/
├── INDEX.md                        <- Master brain router (<= 6 KB)
├── specbrain.config.json           <- Public budgets, TTL, scaling & working-set policy
├── 01-taste-dna/                   <- Non-negotiable engineering DNA (4 cards)
├── 02-global-immunity/             <- 16 sanitized GLB-LES-* cards across 5 domains
│   ├── ui-ux-viewports/            <- Overflow, nested :has() Guard, mobile/touch/modals
│   ├── frontend-state/             <- Sub-filters, async races, thin shims, 3-axis modularity
│   ├── backend-apis/               <- Positional RPC/session locks, throttle, server AuthZ
│   ├── databases/                  <- Strict SQL, isolated privacy erasure, soft-delete
│   └── deploy-and-ops/             <- Non-atomic PHP trait Guard, build freshness, gates
├── 03-playbooks-and-packs/         <- Stack packs & debug/Leaf->Branch/pre-mortem workflows
├── 04-knowledge-graph/             <- TTL-tracked systems & AI engineering mental models
├── 05-projects-registry/           <- Local SpecOS project linkage & post-mortems
├── 06-quarantine-inbox/            <- Write-gated proposals/, ideas/, research-clips/
├── 07-cold-archive/                <- Graduated, superseded & deprecated cards
├── engine/
│   ├── brain-cli.mjs               <- Tier 1 zero-dependency CLI (<= 250L)
│   ├── brain-install.mjs           <- One-command global auto-installer for Antigravity/Claude/Codex (<= 250L)
│   ├── brain-hook.mjs              <- Tier 2 deterministic multi-harness lifecycle/git hook adapter (<= 250L)
│   ├── hook-adapters.mjs           <- Antigravity protojson, Claude JSON & debounce helpers (<= 250L)
│   ├── brain-mcp.mjs               <- Tier 3 opt-in local stdio MCP adapter (<= 250L)
│   └── lib/                        <- 12 single-responsibility modules (<= 250L each)
├── skills/skill-specbrain/         <- Tier 1 Agent Skill definition (SKILL.md)
└── docs/
    ├── hooks-and-adapters.md       <- Tier 1/2/3 setup, hooks & opt-in MCP matrix
    ├── scaling-and-metabolism.md   <- O(1) budgets, incremental cache, FTS5 & anti-bloat hygiene
    └── specos-integration.md       <- SpecOS L1 <-> SpecBrain L2 bridge guide
```

---

## Requirements & License

* **Node.js** (v18+; Node `22.5+` automatically enables built-in `node:sqlite` FTS5).
* **Any AI Assistant** (Antigravity, Claude Code, Cursor, Codex, Windsurf, Copilot).
* Licensed under the [MIT License](LICENSE).
