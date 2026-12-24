---
id: PACK-TS-REACT-VITE
type: stack-pack
epistemic: battle-tested
authority: strong-default
stacks: [typescript, react, vite, css]
layers: [frontend, ui-ux, build]
triggers: ["vite.config.*", "tsconfig.json", "src/**/*.tsx"]
last_verified: 2026-12-24
ttl_days: 365
---

# Stack Pack: TypeScript + React + Vite Multi-Surface

- **Single-Source `@shared` Alias:** Wire both `tsconfig.json` (`paths`) and `vite.config.ts` (`resolve.alias`) to `shared/*`; forbid duplicate copies across surfaces.
- **Thin Route Shims:** Keep `src/views/*.tsx` and `src/pages/*.tsx` as 1–6 line re-exports pointing to `src/features/<domain>/`.
- **Lazy Heavy Modules:** Isolate editors, charts, and interactive simulators behind `React.lazy` + `<Suspense>` to keep main bundles lean.
- **Lossless CSS Partials:** Split CSS `> 400L` into ordered `@import` manifests and verify relative `url(...)` paths plus manifest asset existence after build.
- **Verification:** Run `tsc --noEmit`, `npm run build` on ALL surfaces consuming `shared/`, and verify `0` new circular imports.
