# Architecture

> **Status:** describes the system **as it is today**. Keep it in sync with the code: when a spec in [`specs/`](specs/) is implemented, update this file in the same change.
>
> Last updated: 2026-12-05 (before [Spec 001](specs/001-admin-cms.md)).

## 1. Overview

A personal portfolio and blog. Three parts live in one repository (npm workspaces monorepo):

```
                    ┌───────────────────────────────┐
 Visitor's browser ─▶  apps/web   (Next.js 16)       │  website · port 3001
                    │  pages, layout, styling        │
                    └──────────────┬────────────────┘
                                   │ HTTP, server to server (JSON)
                    ┌──────────────▼────────────────┐
                    │  apps/api   (NestJS 12)        │  REST API · port 4000
                    │  rules, validation, security   │
                    └──────────────┬────────────────┘
                                   │ Prisma 7 (pg driver adapter)
                    ┌──────────────▼────────────────┐
                    │  PostgreSQL 17 (Docker)        │  data · host port 54320
                    └───────────────────────────────┘

     packages/shared: Zod schemas + TypeScript types, imported by both apps
```

Principles:

- **The browser never calls the API.** The Next.js server fetches data, renders HTML and sends finished pages. Good for first-load speed and for search engines and link previews.
- **Only the API touches the database.**
- **One contract.** `packages/shared` defines every request and response shape. The API validates input with it; the web app uses its types. A change on one side shows up as a type error on the other.
- **Short form + long form.** Every project has a `summary` and a Markdown case study (`content`); every post has an `excerpt` (TL;DR) and Markdown `content`.

## 2. Repository layout

```
portfolio/
├─ package.json            workspace root, scripts that run all apps
├─ docker-compose.yml      local Postgres
├─ CLAUDE.md               conventions for humans and AI agents
├─ docs/                   this file + specs
├─ packages/shared/src/    common.ts · project.ts · post.ts · profile.ts
├─ apps/api/
│  ├─ prisma/              schema.prisma · migrations/ · seed.ts
│  ├─ prisma7.config.ts    Prisma CLI config (schema path, DATABASE_URL)
│  ├─ src/main.ts          bootstrap
│  ├─ src/app.setup.ts     HTTP setup shared by server and e2e tests
│  ├─ src/app.module.ts    root module
│  ├─ src/config/          env validation
│  ├─ src/common/          guard, decorator, error filter, utils
│  ├─ src/prisma/          PrismaService (global)
│  ├─ src/health/          GET /api/health
│  ├─ src/{projects,posts,profile}/   feature modules
│  └─ test/                e2e tests
└─ apps/web/src/
   ├─ app/                 routes (folder = URL, page.tsx = page)
   ├─ components/          reusable UI
   └─ lib/                 content.ts (data) · api-client.ts · format.ts · site.ts
```

## 3. Request lifecycle

A visitor opens `/projects/multi-tenant-onboarding-saas`:

1. Next.js matches `app/projects/[slug]/page.tsx`.
2. The page calls `getProject(slug)` in `lib/content.ts`.
3. `getProject` is a `'use cache'` function. A cached result is returned immediately (steps 4–9 skipped).
4. On a miss, `lib/api-client.ts` sends `GET {API_URL}/projects/:slug`.
5. **Controller** validates `:slug` with the shared `slugSchema` (invalid → 400).
6. **Service** applies rules (missing → 404).
7. **Repository** queries Postgres through Prisma.
8. **Mapper** converts the row into the public `ProjectDetail` DTO.
9. JSON returns to Next.js.
10. Next.js renders HTML with shared components and streams it to the browser.

## 4. API (`apps/api`)

### 4.1 Layering (every feature module)

| Layer                        | Responsibility                               | Must not                   |
| ---------------------------- | -------------------------------------------- | -------------------------- |
| Controller `*.controller.ts` | Routes, input validation via shared schemas  | Hold rules or query the DB |
| Service `*.service.ts`       | Business rules                               | Know HTTP or SQL details   |
| Repository `*.repository.ts` | Prisma queries; the **only** Prisma importer | Hold business rules        |
| Mapper `*.mapper.ts`         | DB row → public DTO                          | Fetch data                 |

### 4.2 Cross-cutting

| Concern    | Where                                                         | Behaviour                                                    |
| ---------- | ------------------------------------------------------------- | ------------------------------------------------------------ |
| Config     | `src/config/env.ts`                                           | Zod-validated at startup; app refuses to boot on bad config  |
| Validation | `StandardSchemaValidationPipe` (global) + `@Body({ schema })` | 400 with one message per field                               |
| DB errors  | `common/filters/prisma-exception.filter.ts`                   | P2002 → 409, P2025 → 404, others → generic 500               |
| Admin auth | `@AdminOnly()` → `ApiKeyGuard`                                | `x-api-key` header vs `ADMIN_API_KEY`, constant-time compare |
| Health     | `GET /api/health`                                             | Runs `SELECT 1`                                              |
| CORS       | `CORS_ORIGINS` env                                            | Defaults to `http://localhost:3001`                          |

### 4.3 Endpoints

| Method                | Route                   | Auth     | Notes                             |
| --------------------- | ----------------------- | -------- | --------------------------------- |
| GET                   | `/api/health`           |          |                                   |
| GET / PUT             | `/api/profile`          | PUT: key | Profile + experiences             |
| GET                   | `/api/projects`         |          | `?featured&page&limit`            |
| GET                   | `/api/projects/:slug`   |          |                                   |
| POST / PATCH / DELETE | `/api/projects[/:slug]` | key      |                                   |
| GET                   | `/api/posts`            |          | Published only, `?tag&page&limit` |
| GET                   | `/api/posts/:slug`      |          | Published only                    |
| POST / PATCH / DELETE | `/api/posts[/:slug]`    | key      |                                   |

List responses use the `Paginated<T>` envelope: `{ items, page, limit, total, totalPages }`.

### 4.4 Data model

| Table        | Purpose                   | Notes                                                        |
| ------------ | ------------------------- | ------------------------------------------------------------ |
| `Profile`    | Name, bios, links, skills | Single row, `id = 1`                                         |
| `Experience` | Job history               | Replaced wholesale by the seed                               |
| `Project`    | Projects                  | `slug` unique; `techStack String[]`; `featured`, `sortOrder` |
| `Post`       | Blog posts                | `status` DRAFT/PUBLISHED; `tags String[]`; cross-post URLs   |

Rules:

- A post is public only when `status = PUBLISHED` and `publishedAt <= now()`, which allows scheduled posts.
- The first publish stamps `publishedAt` automatically; an explicit date always wins.
- Reading time is derived from content (220 wpm, code blocks ignored), not stored.

## 5. Website (`apps/web`)

### 5.1 Data and caching

- All reads go through `lib/content.ts`. Each function is `'use cache'` + `cacheLife('minutes')` + `cacheTag(...)`.
- `next build` prerenders every page from API data, so **the API must be running during a build**.
- Visitors receive the saved HTML. When it is a few minutes old, the next request still gets it instantly and triggers a background refresh (stale-while-revalidate). Nobody waits for a rebuild.
- An open page does not update itself. New content appears on the next load (today: within minutes).

### 5.2 Routes

| URL                                         | Rendering                                                                   | Content                                           |
| ------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------- |
| `/`                                         | Static (cached)                                                             | Hero, skills, featured projects, latest posts     |
| `/projects`                                 | Static                                                                      | All projects                                      |
| `/projects/[slug]`                          | Prerendered for known slugs; unknown slugs stream in (Partial Prerendering) | Case study                                        |
| `/blog`, `/blog/[slug]`, `/blog/tags/[tag]` | Same pattern                                                                | Posts; TL;DR box; cross-post links; canonical URL |
| `/about`                                    | Static                                                                      | Long bio, experience timeline, skills             |
| `/sitemap.xml`                              | Static                                                                      | All public URLs                                   |

Dynamic routes await `params` inside `<Suspense>`. An unknown slug renders the not-found UI with `noindex`, but HTTP status 200 (a side effect of streaming).

### 5.3 UI

- Tailwind CSS 4; theme colours as CSS variables in `app/globals.css`; dark mode follows the OS.
- One `Markdown` component (react-markdown + GFM, raw HTML disabled) renders all long-form text.

## 6. Content management (today)

- `apps/api/prisma/seed.ts` holds the core content. It is idempotent: upsert by slug, experiences replaced.
- Other changes: `curl` with the `x-api-key` header (see README).

## 7. Tooling

| Concern | Tool                                                                                 |
| ------- | ------------------------------------------------------------------------------------ |
| Tests   | Vitest: unit (`*.spec.ts`), e2e (`test/*.e2e-spec.ts`, needs DB)                     |
| Lint    | oxlint (api), ESLint (web)                                                           |
| Format  | Prettier (root config)                                                               |
| Types   | TypeScript strict everywhere; `npm run typecheck -w web` generates route types first |
| Commits | Conventional Commits, scopes `web` / `api` / `shared`                                |

## 8. Known limitations

| Limitation                                          | Planned fix                               |
| --------------------------------------------------- | ----------------------------------------- |
| Admin access is one shared API key, used via `curl` | Spec 001: login, sessions, admin UI       |
| New content takes minutes to appear                 | Spec 001: on-demand cache refresh on save |
| Build needs a running API                           | Deployment concern, out of scope          |
| Unknown slugs return 200 (with `noindex`)           | Accepted trade-off of streaming           |
