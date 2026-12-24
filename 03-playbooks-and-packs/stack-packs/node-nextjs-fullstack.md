---
id: PACK-NODE-NEXTJS
type: stack-pack
epistemic: battle-tested
authority: strong-default
stacks: [nodejs, nextjs, react, typescript]
layers: [frontend, backend-api, cache]
triggers: ["app/**/page.tsx", "app/**/route.ts", "next.config.*"]
last_verified: 2026-12-24
ttl_days: 365
---

# Stack Pack: Node.js + Next.js App Router Full-Stack

- **Server/Client Boundary Guard:** Mark server-only DB clients, secrets, and auth helpers with `import 'server-only'`; never import server modules into `'use client'` trees.
- **Thin Route Segments (`≤ 150L`):** Keep `app/**/page.tsx` and `route.ts` thin, delegating UI to `features/<domain>/` and mutations to validated server services.
- **Shared Schemas (`shared/`):** Place Zod schemas and pure domain types in `shared/` with zero imports from `app/`.
- **Explicit Cache Revalidation:** Pair every DB mutation with explicit `revalidatePath` / `revalidateTag` calls documented in a cache invalidation matrix.
- **Verification:** Run `tsc --noEmit` and `next build` after every shared or route-segment change.
