---
name: Stale lib declarations after schema changes
description: After changing lib/db or other libs, typecheck:libs must run before artifact typechecks see new exports.
---

# Stale Lib Declarations

## The rule
After changing any file in `lib/*` (schema, exports, types), run `pnpm run typecheck:libs` before running artifact-level typechecks (`pnpm --filter @workspace/api-server run typecheck`, etc.).

## Why
`lib/*` packages are composite and emit declarations via `tsc --build`. Artifact packages import from the compiled declarations, not from source. If you add a new export to `lib/db` and immediately typecheck the API server, the old `.d.ts` files don't include it yet → TS2305 "Module has no exported member".

## How to apply
Sequence for any lib change:
1. Edit `lib/*` source
2. `pnpm run typecheck:libs` — rebuilds declarations
3. Then run artifact typechecks

The codegen script already does this automatically (`pnpm --filter @workspace/api-spec run codegen` runs typecheck:libs at the end), so this only bites when you manually add DB schema or other lib changes without codegen.
