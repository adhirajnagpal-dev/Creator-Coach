# TenK - AI Growth Coach

## Overview

Full-stack web application — an AI-powered growth coach that helps early-stage creators navigate the 0-to-10K follower journey with personalized milestones, weekly experiments, and progress tracking.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/tenk)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM (lib/db)
- **Auth**: JWT (bcryptjs + jsonwebtoken) stored in localStorage
- **Validation**: Zod (zod/v4), drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle for api-server)
- **Styling**: Tailwind CSS with dark purple theme

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/tenk run dev` — run frontend locally

## Project Structure

```
artifacts/
  api-server/       # Express 5 backend
    src/
      routes/       # auth, user, dashboard, experiments, analytics, roadmap, coach, follower-logs
      middlewares/  # requireAuth JWT middleware
      lib/          # milestones helper, logger
  tenk/             # React + Vite frontend
    src/
      pages/        # home, login, signup, onboarding, dashboard, roadmap, experiments, analytics, coach, settings
      components/   # UI components

lib/
  db/               # Drizzle ORM schema + connection
    src/schema/     # users, follower-logs, experiments, posts, chat-messages
  api-spec/         # OpenAPI 3.1 spec (openapi.yaml)
  api-client-react/ # Generated React Query hooks
  api-zod/          # Generated Zod validation schemas
```

## Features

- Landing page with hero, stats, and feature preview
- Multi-step onboarding (platform, niche, stats, content types, goals)
- Dashboard with game-like progress bar, weekly experiments, pivot signals, growth chart
- Visual roadmap with 7 milestone phases (0→100→500→1K→2.5K→5K→7.5K→10K)
- Experiments library with AI-generated personalized experiments
- Analytics with content type breakdown and growth velocity charts
- AI Coach chat with context-aware responses based on user data
- Settings page for profile updates

## Auth Flow

JWT-based auth with bcrypt password hashing. Token stored in localStorage. All protected API calls send `Authorization: Bearer <token>` header.

## Important Notes

- The `lib/api-zod/src/index.ts` file must only export from `./generated/api` (not `./generated/types`) — the codegen script handles this automatically.
- After any OpenAPI spec change, re-run codegen: `pnpm --filter @workspace/api-spec run codegen`
