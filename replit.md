# Cal AI

A CalAI-clone mobile app for AI-powered food photo analysis and calorie/macro tracking with a dark-themed UI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/cal-tracker run dev` — run the Expo mobile app (port 21929)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + bcryptjs + jsonwebtoken (JWT auth)
- DB: PostgreSQL + Drizzle ORM
- Mobile: Expo (React Native) + Expo Router (file-based)
- AI: OpenAI Vision via Replit AI Integration (`@workspace/integrations-openai-ai-server`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Charts: react-native-svg (custom DonutChart, BarChart)

## Where things live

- `lib/api-spec/openapi.yaml` — source-of-truth OpenAPI spec
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/db/src/schema/` — Drizzle DB schema (users, food-logs)
- `artifacts/api-server/src/routes/` — Express route handlers (auth, users, food-logs, analytics)
- `artifacts/cal-tracker/app/` — Expo Router screens
- `artifacts/cal-tracker/context/AuthContext.tsx` — JWT auth state + token storage
- `artifacts/cal-tracker/components/` — DonutChart, BarChart, FoodLogItem

## Architecture decisions

- **JWT auth via bcryptjs + jsonwebtoken**: Clerk managed setup failed ("missing userId"), so we use custom JWT stored in AsyncStorage
- **Orval `indexFiles: false`**: Prevents Orval from generating a barrel `src/index.ts` that conflicts when both Zod schemas and TS types export the same names
- **bcryptjs over bcrypt**: bcrypt requires native build scripts (blocked by pnpm sandbox); bcryptjs is pure JS
- **OpenAI Vision model `gpt-5.4`**: Used for food photo analysis; returns structured JSON with nutrition data
- **Base64 image limit 50mb**: Express body limit raised to handle full-resolution food photos passed to OpenAI

## Product

- **Welcome/Auth flow**: Onboarding screen → Sign Up or Sign In with email/password
- **Home dashboard**: Daily calorie & macro donut rings, food log list, FAB to scan
- **Scan screen**: Camera or gallery picker → OpenAI Vision analysis → nutrition breakdown → save to log
- **Analytics**: Weekly/monthly calorie + macro bar charts with averages
- **Settings**: Edit daily calorie/protein/carbs/fat goals, profile info, logout

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after editing `openapi.yaml`
- `lib/api-zod/src/index.ts` is manually maintained (not generated) — do not delete it
- `tsconfig.json` root references: `lib/integrations-openai-ai-server` and `lib/integrations-openai-ai-react` must stay for typecheck:libs
- bcrypt is installed but **non-functional** (native binding ignored); use bcryptjs in auth routes

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
