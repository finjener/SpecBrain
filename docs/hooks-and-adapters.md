# SpecBrain — Turnkey Auto-Activation, Hooks & Opt-in MCP

**Directory:** `docs/hooks-and-adapters.md`  
**Model:** One zero-dep core (`engine/lib/*.mjs`), **one-command turnkey installation** activating Skill + Rule Anchor + Deterministic Lifecycle Hooks automatically across every detected local AI harness (**0 idle MCP token tax**).

---

## One-Command Turnkey Install (Auto-Activates Tier 1 + Tier 2)

```bash
node engine/brain-cli.mjs install          # Installs runtime to ~/.agents/specbrain + auto-wires all detected harnesses
node engine/brain-cli.mjs status           # Shows live status across Antigravity, Claude Code & Codex CLI
node engine/brain-cli.mjs uninstall        # Cleanly removes only SpecBrain hooks, symlinks & rule anchor
```

What `install` wires automatically (idempotent, never clobbers existing user configs or `specbrain.local.json`):
1. **Standalone Runtime:** Copies `SpecBrain` (without `.git`/cache) into `~/.agents/specbrain`.
2. **Antigravity (`~/.gemini/config/`):** Symlinks global skill + merges `"specbrain"` into `hooks.json` using strict protojson (`SessionStart` stack/L1 digest, debounced `PreInvocation` `invocationNum === 0` JIT immunity, and `PreToolUse` `run_command` `git commit` mechanical guard).
3. **Claude Code (`~/.claude/`):** Symlinks global skill + `CLAUDE.md` rule link + merges `SessionStart` & `PreToolUse` (`Edit|Write|MultiEdit` `pre-edit`) into `settings.json` preserving all existing hooks/permissions.
4. **Codex CLI (`~/.codex/`):** Symlinks global skill + `AGENTS.md` rule anchor.
5. **Global Rule Anchor (`~/.agents/AGENTS.md`):** Injects a fenced `<!-- specbrain:start -->` 1-bullet awareness anchor (~50 tokens).

---

## Git `pre-commit` Chaining (Optional Repo-Level Gate)

Append to any repo's `.git/hooks/pre-commit` (never overwrites existing hooks; `SpecOS` hooks already chain this automatically when `SPECBRAIN_ROOT` is set):
```sh
node ~/.agents/specbrain/engine/brain-hook.mjs pre-commit --cwd "$(git rev-parse --show-toplevel)" || exit 1
```
* **Zero-Noise Law:** `0` matches = `0` bytes stdout (`{}` in Antigravity protojson). Editor hooks are **fail-open**; commit guards are **fail-closed** (`--warn-only` for advisory mode).

---

## Tier 3 (Opt-in Adapter): Local Stdio MCP (`engine/brain-mcp.mjs`)

| Environment | Enable MCP? | Rationale |
|---|:---:|---|
| Shell-capable IDEs (Antigravity, Claude Code, Cursor, Codex) | **No** | `brain-cli.mjs install` (Skill + Hooks) is faster, deterministic & avoids eager-schema token tax |
| Shell-less GUI clients (Claude Desktop) | **Yes** | Cannot invoke `brain-cli.mjs` or hooks |
| Write-gated sandboxed multi-agent swarms | **Yes** | Enforces mechanical quarantine (`brain_propose` only) |

```json
{
  "mcpServers": {
    "specbrain": {
      "command": "node",
      "args": ["/path/to/specbrain/engine/brain-mcp.mjs"],
      "env": { "SPECBRAIN_ROOT": "/path/to/specbrain" }
    }
  }
}
```
