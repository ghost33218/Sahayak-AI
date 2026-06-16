# SahayakAI (सहायक)

Offline-first AI assistant for rural India — serves farmers, ASHA health workers, and rural teachers in Hindi with zero data required after the first load.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/sahayak-ai run dev` — run the frontend (port 20063)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Optional env: `GROQ_API_KEY` — enables online AI mode (llama-3.1-8b-instant); without it the app falls back to offline response mode

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Wouter routing + Tailwind CSS + shadcn/ui + framer-motion
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- AI: Groq API (online) / offline fallback responses / WebLLM-ready (on-device)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/conversations.ts` — DB schema (conversations + messages tables)
- `artifacts/api-server/src/routes/` — Express route handlers (conversations, ai, stats, health)
- `artifacts/sahayak-ai/src/` — React frontend
  - `pages/home.tsx` — persona selection home
  - `pages/chat.tsx` — AI chat interface per persona
  - `pages/history.tsx` — conversation history
  - `pages/about.tsx` — about/feature showcase

## Architecture decisions

- **Offline-first**: AI chat falls back to curated offline responses per persona when GROQ_API_KEY is absent or Groq call fails; WebLLM (on-device) is the intended long-term path.
- **OpenAPI-first**: All API contracts are in `openapi.yaml`; Orval generates React Query hooks and Zod schemas. Never hand-write types that codegen produces.
- **Persona system**: Each of the 3 personas (farmer, asha_worker, teacher) has its own system prompt in the `/ai/chat` route. Hindi is the default response language.
- **Stats overview**: Lightweight aggregation endpoint powers the home page community impact section without expensive queries.
- **No auth**: The app is designed for anonymous community use with shared local storage.

## Product

- Home: Choose Farmer / ASHA Worker / Teacher persona — see sample questions, community stats
- Chat: Conversational AI with voice input (Web Speech API), Hindi/English toggle, offline/online mode indicator, conversation history sidebar
- History: Browse all past conversations, filter by persona, delete
- About: Feature showcase explaining offline-first approach

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After adding new DB schema, run `pnpm run typecheck:libs` before API server typecheck or you'll get stale declaration errors.
- `AiChatBody` is the correct Zod import name (not `AiChatInput`) — Orval names body schemas `<OperationId>Body`.
- Body schema component names in openapi.yaml must NOT match `<OperationIdPascal>Body` or you get TS2308 collisions.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
