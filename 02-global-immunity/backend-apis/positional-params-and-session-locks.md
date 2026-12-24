---
id: GLB-LES-007
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [php, python, nodejs, typescript]
layers: [backend-api, contract, perf]
triggers: ["**/external/**/*.php", "**/api/**/*.ts", "**/routers/**/*.py"]
last_verified: 2026-12-24
ttl_days: 730
---

# Maintain Positional RPC Parameter Parity & Release Read-Only Session Locks Early

- **Root Cause:** Declaring external RPC parameter schemas in a different positional order from the handler method silently swapped arguments at dispatch time; read-only AJAX endpoints holding exclusive server session locks serialized concurrent dashboard requests into multi-second stalls.
- **Prevention Rule:** Keep external parameter schema declarations in exact positional order with handler signatures (asserted by contract tests), release session locks immediately after auth checks on read-only endpoints (`session_write_close` / framework equivalent), and register moved classes in class-rename maps.
