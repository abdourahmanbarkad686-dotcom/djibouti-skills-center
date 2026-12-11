# Djibouti Skills Center â€” Architecture

## 1. High-Level Diagram

    Browser (React SPA)
        â”‚  HTTPS / JSON
        â–¼
    Express API (Node.js)
        â”‚
        â”œâ”€â”€â–º Prisma ORM â”€â”€â–º PostgreSQL
        â”œâ”€â”€â–º S3-compatible storage (videos, PDFs, CVs)
        â””â”€â”€â–º Redis (Phase 11+: caching, rate limits, sessions)

## 2. Repository Structure

    Djibouti Skills Center/
    â”œâ”€â”€ frontend/     React + Vite + TypeScript
    â”œâ”€â”€ backend/      Express + TypeScript + Prisma
    â”œâ”€â”€ shared/       Shared types, Zod schemas, constants
    â”œâ”€â”€ docs/         Planning and technical docs
    â”œâ”€â”€ .github/      CI workflows
    â”œâ”€â”€ docker-compose.yml
    â”œâ”€â”€ README.md
    â””â”€â”€ .gitignore

## 3. Technology Stack

| Layer | Choice | Version |
|---|---|---|
| Runtime | Node.js | 22.x LTS |
| Frontend framework | React | 19.x |
| Build tool | Vite | 6.x |
| Styling | Tailwind CSS | 4.x |
| UI components | shadcn/ui | latest |
| Language | TypeScript | 5.7+ |
| Backend framework | Express | 5.x |
| ORM | Prisma | 6.x |
| Database | PostgreSQL | 17.x |
| Frontend tests | Vitest + RTL | latest |
| Backend tests | Vitest + Supertest | latest |
| E2E | Playwright | latest |
| Lint | ESLint | 9.x flat |
| Format | Prettier | 3.x |

## 4. Frontend Architecture

Feature-sliced. Each feature owns its pages, hooks, API calls, and schemas.

    src/
    â”œâ”€â”€ app/          App root, router, providers
    â”œâ”€â”€ components/
    â”‚   â”œâ”€â”€ ui/       shadcn/ui primitives
    â”‚   â”œâ”€â”€ forms/    Form wrappers
    â”‚   â”œâ”€â”€ navigation/
    â”‚   â”œâ”€â”€ courses/
    â”‚   â””â”€â”€ dashboard/
    â”œâ”€â”€ features/
    â”‚   â”œâ”€â”€ auth/
    â”‚   â”œâ”€â”€ courses/
    â”‚   â”œâ”€â”€ learning/
    â”‚   â”œâ”€â”€ assessments/
    â”‚   â”œâ”€â”€ certificates/
    â”‚   â”œâ”€â”€ skills/
    â”‚   â””â”€â”€ admin/
    â”œâ”€â”€ layouts/      Public / Auth / Dashboard / Learning
    â”œâ”€â”€ hooks/        Shared hooks
    â”œâ”€â”€ services/     apiClient
    â”œâ”€â”€ store/        Zustand stores
    â”œâ”€â”€ types/
    â”œâ”€â”€ utils/
    â””â”€â”€ main.tsx

**State management**

| Concern | Tool |
|---|---|
| Server state | TanStack Query |
| Auth | Zustand |
| UI (modals, theme) | Zustand / local state |
| Forms | React Hook Form + Zod |

**Routing**
- React Router v7
- Lazy-loaded route modules
- `<RequireAuth roles={[...]}>` gate
- Role-based landing redirect

## 5. Backend Architecture

Modular monolith. Each domain is a self-contained module with four layers:

    routes â†’ controller â†’ service â†’ repository â†’ Prisma

    src/
    â”œâ”€â”€ config/       env, db, storage
    â”œâ”€â”€ middleware/   auth, validate, errorHandler, rateLimiter, logger
    â”œâ”€â”€ modules/
    â”‚   â”œâ”€â”€ auth/
    â”‚   â”œâ”€â”€ users/
    â”‚   â”œâ”€â”€ courses/
    â”‚   â”œâ”€â”€ learning/
    â”‚   â”œâ”€â”€ assessments/
    â”‚   â”œâ”€â”€ certificates/
    â”‚   â”œâ”€â”€ skills/
    â”‚   â””â”€â”€ admin/
    â”œâ”€â”€ routes/       router index
    â”œâ”€â”€ utils/        AppError, pagination
    â””â”€â”€ server.ts

**Layer rules**

| Layer | Does | Never does |
|---|---|---|
| Route | HTTP path â†’ controller | Logic |
| Controller | Parse â†’ call service â†’ respond | DB access |
| Service | Business logic, orchestration | HTTP |
| Repository | Prisma queries | Business logic |

## 6. API Conventions

- Base path: `/api/v1`
- Success:
      { "success": true, "data": {...}, "meta": {...} }
- Error:
      { "success": false, "error": { "code": "...", "message": "...", "details": [...] } }

Documented via OpenAPI 3.0, generated from Zod schemas, served at
`/api/docs` in development.

## 7. Authentication Architecture

| Token | Lifetime | Storage |
|---|---|---|
| Access (JWT) | 15 min | In-memory (Zustand) |
| Refresh (opaque) | 7 days | HttpOnly, Secure, SameSite=Strict cookie |

- Passwords: bcrypt cost 12.
- Refresh tokens: rotated on every use; old token family revoked.
- Authorization: `requireAuth` â†’ `requireRole([...])` â†’ `requireOwnership`.

## 8. Deployment Architecture

    Vercel (frontend static + CDN)
        â”‚
        â–¼
    Railway / Render (backend container)
        â”‚
        â”œâ”€â”€â–º Neon / Supabase (PostgreSQL)
        â”œâ”€â”€â–º Cloudflare R2 (S3-compatible storage)
        â””â”€â”€â–º Upstash (Redis, Phase 11+)

## 9. Security Checklist

- Helmet headers
- CORS whitelist
- Rate limiting per endpoint class
- Input validation with Zod
- File upload MIME + size checks
- Audit logging of admin actions
- No secrets in Git
- HTTPS everywhere