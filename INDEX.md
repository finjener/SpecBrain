# SpecBrain — Master Brain Index (`INDEX.md`)

> **Role:** Cross-Project Engineering Second Brain, Context Compiler & Mistake Immunity Hub (`L2` companion to `L1 SpecOS`).  
> **Architecture:** Zero-dependency Core + **Tier 1 Skill & CLI (Default)** + **Tier 2 Deterministic Hooks** + **Tier 3 Opt-in MCP**.  
> **Modularity Law:** Atomic cards `≤ 4 KB` · Index files `≤ 6 KB` · Engine modules `≤ 250L` · Every folder `≤ 12` direct files.

---

## Brain Architecture Map

| Horizon / Layer | Directory | Purpose | Default Injection |
|---|---|---|---|
| **Engineering Taste DNA** | [`01-taste-dna/INDEX.md`](01-taste-dna/INDEX.md) | Non-negotiable engineering principles, craftsmanship & security red lines | `plan`, `review`, `code` (matched) |
| **Global Mistake Immunity** | [`02-global-immunity/INDEX.md`](02-global-immunity/INDEX.md) | Sanitized `GLB-LES-*` cross-project lessons & mechanical `Guard` regexes | `code`, `debug`, `review`, `plan`, `guard` |
| **Playbooks & Stack Packs** | [`03-playbooks-and-packs/INDEX.md`](03-playbooks-and-packs/INDEX.md) | Reusable stack profiles and step-by-step engineering workflows | `code`, `debug`, `plan` (matched) |
| **Knowledge Graph** | [`04-knowledge-graph/INDEX.md`](04-knowledge-graph/INDEX.md) | Verified mental models and trade-offs with explicit TTLs | `plan`, `search` |
| **Projects Registry** | [`05-projects-registry/INDEX.md`](05-projects-registry/INDEX.md) | Local SpecOS project linkage & sanitized post-mortem summaries | `plan`, `premortem` |
| **Quarantine Inbox** | [`06-quarantine-inbox/README.md`](06-quarantine-inbox/README.md) | Write-gated `proposals/`, raw `ideas/`, and `research-clips/` | **STRICTLY EXCLUDED** from `code`/`debug`/`review` |
| **Cold Archive** | [`07-cold-archive/README.md`](07-cold-archive/README.md) | `graduated`, `superseded`, and `deprecated` cards pruned by `doctor` | Excluded (audit history only) |

---

## Integration Guides & Quick Commands

* **Access Tiers, Hooks & Opt-in MCP:** [`docs/hooks-and-adapters.md`](docs/hooks-and-adapters.md)
* **Scaling, Cache/FTS5 & Anti-Bloat:** [`docs/scaling-and-metabolism.md`](docs/scaling-and-metabolism.md)
* **SpecOS L1 ↔ SpecBrain L2 Loop:** [`docs/specos-integration.md`](docs/specos-integration.md)
* **Agent Skill Definition:** [`skills/skill-specbrain/SKILL.md`](skills/skill-specbrain/SKILL.md)

```bash
node engine/brain-cli.mjs install
node engine/brain-cli.mjs status
node engine/brain-cli.mjs context --mode code --stack react,css --files src/features/cart/Cart.tsx
node engine/brain-cli.mjs scope-budget --cwd /path/to/repo --files src/features/cart/Cart.tsx
node engine/brain-cli.mjs guard --cwd /path/to/repo --staged
node engine/brain-cli.mjs premortem /path/to/PLAN.md
node engine/brain-cli.mjs search "rate limit throttle"
node engine/brain-cli.mjs seed-project /path/to/specos-project --stacks ts-react-vite --dry-run
node engine/brain-hook.mjs pre-edit --files src/styles/app.css --budget 600
node engine/brain-cli.mjs index --stats
node engine/brain-cli.mjs doctor --prune
node engine/brain-cli.mjs verify
```
