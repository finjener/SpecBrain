# Quarantine Inbox (`06-quarantine-inbox/README.md`)

> **STRICT QUARANTINE RULE:** Files inside `06-quarantine-inbox/` are **NEVER** injected into `code`, `debug`, or `review` context compilations. They are only visible during explicit `--mode plan --include-quarantine` exploration or manual review.

## Buckets
* `proposals/` — Write-gated staging queue for AI agents (`brain_propose` MCP tool / `brain capture --bucket proposals`). Promote verified cards via `node engine/brain-cli.mjs promote`.
* `ideas/` — Raw product sketches and architecture hypotheses.
* `research-clips/` — External article summaries, benchmark notes, and tool evaluations awaiting hands-on validation.
