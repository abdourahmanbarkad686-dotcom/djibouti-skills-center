# DjiboutiLearn — Architecture

## 1. High-Level Diagram

    Browser (React SPA)
        │  HTTPS / JSON
        ▼
    Express API (Node.js)
        │
        ├──► Prisma ORM ──► PostgreSQL
        ├──► S3-compatible storage (videos, PDFs, CVs)
        └──► Redis (Phase 11+: caching, rate limits, sessions)

## 2. Repository Structure

    djiboutilearn/
    ├── frontend/     React + Vite + TypeScript
    ├── backend/      Express + TypeScript + Prisma
    ├── shared/       Shared types, Zod schemas, constants
    ├── docs/         Planning and technical docs
    ├── .github/      CI workflows
    ├── docker-compose.yml
    ├── README.md
    └── .gitignore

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
    ├── app/          App root, router, providers
    ├── components/
    │   ├── ui/       shadcn/ui primitives
    │   ├── forms/    Form wrappers
    │   ├── navigation/
    │   ├── courses/
    │   └── dashboard/
    ├── features/
    │   ├── auth/
    │   ├── courses/
    │   ├── learning/
    │   ├── assessments/
    │   ├── certificates/
    │   ├── skills/
    │   └── admin/
    ├── layouts/      Public / Auth / Dashboard / Learning
    ├── hooks/        Shared hooks
    ├── services/     apiClient
    ├── store/        Zustand stores
    ├── types/
    ├── utils/
    └── main.tsx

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

    routes → controller → service → repository → Prisma

    src/
    ├── config/       env, db, storage
    ├── middleware/   auth, validate, errorHandler, rateLimiter, logger
    ├── modules/
    │   ├── auth/
    │   ├── users/
    │   ├── courses/
    │   ├── learning/
    │   ├── assessments/
    │   ├── certificates/
    │   ├── skills/
    │   └── admin/
    ├── routes/       router index
    ├── utils/        AppError, pagination
    └── server.ts

**Layer rules**

| Layer | Does | Never does |
|---|---|---|
| Route | HTTP path → controller | Logic |
| Controller | Parse → call service → respond | DB access |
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
- Authorization: `requireAuth` → `requireRole([...])` → `requireOwnership`.

## 8. Deployment Architecture

    Vercel (frontend static + CDN)
        │
        ▼
    Railway / Render (backend container)
        │
        ├──► Neon / Supabase (PostgreSQL)
        ├──► Cloudflare R2 (S3-compatible storage)
        └──► Upstash (Redis, Phase 11+)

## 9. Security Checklist

- Helmet headers
- CORS whitelist
- Rate limiting per endpoint class
- Input validation with Zod
- File upload MIME + size checks
- Audit logging of admin actions
- No secrets in Git
- HTTPS everywhere