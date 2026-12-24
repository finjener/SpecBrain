---
id: PACK-PY-FASTAPI
type: stack-pack
epistemic: battle-tested
authority: strong-default
stacks: [python, fastapi, sql]
layers: [backend-api, database]
triggers: ["**/routers/**/*.py", "**/services/**/*.py", "**/alembic/**"]
last_verified: 2026-12-24
ttl_days: 365
---

# Stack Pack: Python + FastAPI + SQLAlchemy / Alembic

- **Thin Routers (`≤ 200L`):** Limit FastAPI route modules to auth, dependency injection, and Pydantic schema binding; delegate domain logic to `services/<domain>/` (`≤ 350L`).
- **Single-Source Schemas:** Define Pydantic request/response models once per domain (`schemas/<domain>.py`).
- **Reversible Migrations:** Implement both `upgrade()` and `downgrade()` in every Alembic revision and test round-trip against a clean DB.
- **Async Session Safety:** Never share one `AsyncSession` across concurrent `asyncio.gather()` calls or detached background tasks.
- **Verification:** Run `python3 -m py_compile`, linter/typecheck (`ruff`/`mypy`), and contract tests (`200`/`400`/`403`) before frontend binding.
