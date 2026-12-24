# Projects Registry (`05-projects-registry/INDEX.md`)

> Links local L1 `SpecOS` project workspaces to `SpecBrain` and indexes sanitized cross-project post-mortems.

## Linking a Local SpecOS Project

Keep machine-specific absolute paths in your local git-ignored override or pass `--project /path/to/<proj>_p` to `brain context`:

```bash
node engine/brain-cli.mjs context --mode code --project /path/to/myproj_p --files src/features/checkout/Checkout.tsx
node engine/brain-cli.mjs seed-project /path/to/myproj_p --stacks ts-react-vite
node engine/brain-cli.mjs promote /path/to/myproj_p/rules/lessons/ui-ux-and-viewports.md --id LES-001 --category ui-ux-viewports
```

## Sanitized Post-Mortems
* See [`post-mortems/README.md`](post-mortems/README.md) for adding anonymized engineering post-mortems (`≤ 4 KB` each).
