---
id: PACK-PHP-HOSTING
type: stack-pack
epistemic: battle-tested
authority: strong-default
stacks: [php, moodle, sql]
layers: [backend-php, deploy, database]
triggers: ["**/*.php"]
last_verified: 2026-12-24
ttl_days: 365
---

# Stack Pack: PHP 8.2+ Non-Atomic Managed Hosting

- **Frozen Core Protection:** Never bump framework core/plugin `version.php` when production DB versions restrict core upgrade paths; ship versioned SQL migrations + applied-migration ledger.
- **Deploy-Window `require_once`:** Eager-load newly added PHP traits/submodules via `require_once(__DIR__ . '/...')` in the host class so live traffic never crashes between file upload and cache purge.
- **Trait & Scope Hygiene:** Keep `const` declarations on host classes (never traits), verify `global` declarations on extracted methods, and prefix root classes (`\Throwable`, `\stdClass`).
- **Session Lock Release:** Call `session_write_close` early on read-only AJAX endpoints to avoid serialized dashboard loading.
- **Verification:** Run `php -l` on production PHP version and test both *before* and *after* cache purge.
