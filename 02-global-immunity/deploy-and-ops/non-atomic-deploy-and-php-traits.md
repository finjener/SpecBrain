---
id: GLB-LES-013
type: immunity-lesson
epistemic: battle-tested
authority: hard-rule
stacks: [php, moodle]
layers: [deploy, backend-php, modularity]
triggers: ["**/*.php"]
last_verified: 2026-12-24
ttl_days: 730
guard:
  mode: forbid
  regex: "\\btrait\\s+[A-Za-z0-9_]+[\\s\\S]{0,400}?\\bconst\\s+[A-Z0-9_]+\\s*="
---

# Guard Non-Atomic PHP Deploys With Explicit `require_once` & Keep `const` Off Traits

- **Root Cause:** During non-atomic FTP/FTPS uploads prior to framework cache purge, live requests threw `Class/Trait not found` against cached classmaps; moving constants into PHP traits broke older analyzers/runtimes; extracting procedural code into class methods dropped `global` declarations and root `\Namespace` prefixes.
- **Prevention Rule:** Eager-load newly extracted PHP traits/submodules via explicit `require_once(__DIR__ . '/...')` in host classes, declare all constants directly on host classes (never inside traits), and verify `global` declarations plus leading `\` root class prefixes (`\Throwable`, `\stdClass`) on every extracted method.
