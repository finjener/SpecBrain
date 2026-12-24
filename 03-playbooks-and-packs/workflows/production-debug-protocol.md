---
id: PLAY-DEBUG-001
type: playbook
epistemic: battle-tested
authority: strong-default
stacks: [any]
layers: [debug, ops]
triggers: []
last_verified: 2026-12-24
ttl_days: 365
---

# Playbook: Measure-First Production & Local Debugging

1. **Reproduce & Measure First:** Never patch from intuition alone. Capture exact failing HTTP status, SQL query result (read-only `SELECT`), browser `getComputedStyle`/`scrollWidth` (with cache disabled), or failing test trace.
2. **Compile Debug Context:** Run `brain context --mode debug --files <suspect-files>` to check for known stack/layer traps (session locks, stale classmaps, strict SQL, async races, nested CSS `:has()`).
3. **Isolate Root Cause vs. Symptom:** Verify whether the failure is logic, quota calibration, stale build artifact, or environment parity drift before changing code.
4. **Write Regression Lock:** Add the smallest targeted test or static check that fails before the fix and passes after.
5. **Fix → Immunize:** Record the root cause and prevention rule into L1 `rules/lessons/` (and propose to L2 `SpecBrain` if stack-general).
