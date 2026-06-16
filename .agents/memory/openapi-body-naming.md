---
name: OpenAPI body schema naming
description: How to name body schemas in openapi.yaml to avoid TS2308 collisions after Orval codegen.
---

# OpenAPI Body Schema Naming

## The rule
Every request body MUST live in `components/schemas` as a `$ref`. The component name MUST be entity-shaped (e.g. `NoteInput`, `ConversationInput`) — never operation-shaped (e.g. `CreateNoteBody`, `UpdateNoteBody`).

## Why
Orval emits a Zod schema named `<OperationIdPascal>Body` for every operation with a body (e.g. `createNote` → `CreateNoteBody`). It also emits TS types from components into `generated/types/`. The `lib/api-zod` barrel re-exports both with `export *`. If the component name matches the auto-derived name, both files export the same name → TS2308 error. The codegen itself succeeds; only the chained `typecheck:libs` blows up.

## How to apply
When writing openapi.yaml:
- `$ref` every body — never inline it
- Name body schemas after the entity, not the operation: `ConversationInput` not `CreateConversationBody`
- Exception: you CAN use operation-shaped names for non-body schemas (params, responses)

Note: The generated Zod schema import in route files will still be `CreateConversationBody` (Orval's auto-derived name), not the component name. Grep `lib/api-zod/src/generated/api.ts` for the real export names before writing routes.
