# SpecBrain — Scaling, Cache/FTS5 & Anti-Bloat Metabolism

**Directory:** `docs/scaling-and-metabolism.md`  
**Guarantee:** Fixed $O(1)$ LLM token budgets, mechanical fractal folder caps, zero-dependency incremental caching, and semantic bloat prevention from 30 to 10,000+ cards.

---

## 1. The 4 Scaling Guarantees

1. **LLM Context & Working Set Ceilings ($O(1)$ Caps):** `brain-cli.mjs context` caps rules at `--budget` (default `2000` tokens); `brain-hook.mjs pre-edit` caps at `600` tokens (`0` bytes on clean no-match). For application source code, `brain-cli.mjs scope-budget` enforces the 3-axis working set ceiling (`≤10` files / `≤2,500L` / `≤15K` code tokens), layer-aware soft/hard caps with inline `specbrain-waiver: <reason>`, local fan-out (`≤12`), anti-lasagna `Leaf → Branch` seam hints, and auto-decompose slicing.
2. **Fractal Folder Capacity:** Atomic cards stay `≤ 4 KB` and every directory stays `≤ 12` direct files. Sharding 2–3 levels deep holds **720 to 8,640+ active cards** (~3–35 MB) while `07-cold-archive/` stays completely off the hot read path.
3. **Incremental Cache & Built-in FTS5 (`.specbrain-cache/`):**
   * `.specbrain-cache/index.json` caches active card YAML/body keyed by `mtimeMs` + `size`, re-parsing only modified files and computing TTL staleness live on every read. Writes are atomic and fail-open on read-only mounts.
   * On Node.js `22.5+` (including Node 24), `.specbrain-cache/fts5.sqlite` activates automatically once active cards reach `scaling.fts5Threshold` (default `100`) or when forced via `--fts5` / `index --rebuild` — zero npm dependencies, parameterized quoted queries, and transparent JS BM25 fallback on Node `18–22.4`.
   * `.specbrain-cache/` is gitignored and completely disposable (`node engine/brain-cli.mjs index --clear`).
4. **Anti-Bloat Semantic Hygiene (`engine/lib/hygiene.mjs`):**
   * `[DEDUP]` — Flags near-duplicate active cards (Jaccard token overlap `≥ 0.55`) so duplicates merge instead of piling up.
   * `[GLOB-CROWD]` — Flags trigger globs matched by `> 8` active immunity cards to prevent budget dilution; narrow globs or graduate mature rules into linters/`Guard` regexes and archive them.
   * `[QUARANTINE-AGING]` — Flags unreviewed proposals `> 30` days old and archives expired `ideas/` / `research-clips/` (`> ttl_days`) during `doctor --prune`.
   * `[SCALE]` — Reports active/archive counts, densest folder (`X/12`), cache warmth, and FTS5 state.

---

## 2. Cache & Hygiene Commands

```bash
# Inspect cache & FTS5 status
node engine/brain-cli.mjs index --stats

# Force full index + FTS5 rebuild (or wipe disposable cache)
node engine/brain-cli.mjs index --rebuild
node engine/brain-cli.mjs index --clear

# Force FTS5 search even below 100 cards
node engine/brain-cli.mjs search "rate limit throttle" --fts5

# Check LLM working set ceiling, layer-aware caps, local fan-out & Leaf->Branch seams
node engine/brain-cli.mjs scope-budget --cwd /path/to/repo --files src/a.ts,src/b.ts

# Run full metabolism audit (dedup, glob-crowding, quarantine aging, telemetry) & prune expired items
node engine/brain-cli.mjs doctor --prune
```

## 3. Configurable Thresholds (`specbrain.config.json`)

```json
"scaling": {
  "cacheEnabled": true,
  "fts5Threshold": 100,
  "maxCardsPerGlob": 8,
  "dedupThreshold": 0.55,
  "quarantineMaxAgeDays": 30
}
```
