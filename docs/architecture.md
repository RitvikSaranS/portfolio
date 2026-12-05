# Architecture

> **Status:** describes the system **as it is today**. Keep it in sync with the code: when a spec in [`specs/`](specs/) is implemented, update this file in the same change.
>
> Last updated: 2026-12-05 ([Spec 001](specs/001-admin-cms.md) phases 1–4: categories, publishing states, series, static pages, public site, reading experience, authentication).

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
├─ packages/shared/src/    common · publishing · category · project · post · redirect · ai-summary
├─ apps/api/
│  ├─ prisma/              schema.prisma · migrations/ · seed.ts
│  ├─ prisma7.config.ts    Prisma CLI config (schema path, DATABASE_URL)
│  ├─ src/main.ts          bootstrap
│  ├─ src/app.setup.ts     HTTP setup shared by server and e2e tests
│  ├─ src/app.module.ts    root module
│  ├─ src/config/          env validation
│  ├─ src/common/          guard, decorator, error filter, utils, publishing/ (the "live" query)
│  ├─ src/prisma/          PrismaService (global)
│  ├─ src/health/          GET /api/health
│  ├─ src/{categories,projects,posts,redirects}/   feature modules
│  ├─ src/auth/            sign-in (Google, password), sessions, guard
│  ├─ src/audit/           audit log
│  ├─ scripts/             create-admin.ts (npm run admin:create)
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

| Concern    | Where                                                         | Behaviour                                                   |
| ---------- | ------------------------------------------------------------- | ----------------------------------------------------------- |
| Config     | `src/config/env.ts`                                           | Zod-validated at startup; app refuses to boot on bad config |
| Validation | `StandardSchemaValidationPipe` (global) + `@Body({ schema })` | 400 with one message per field                              |
| DB errors  | `common/filters/prisma-exception.filter.ts`                   | P2002 → 409, P2025 → 404, others → generic 500              |
| Admin auth | `@AdminOnly()` → `SessionGuard` (+ 120 req/min)               | Session cookie required (section 4.5)                       |
| Audit      | `@Audited({ entity, action })` → `AuditInterceptor`           | Logs successful admin writes with user, IP and browser      |
| Rate limit | `@nestjs/throttler` (global guard)                            | 300/min per IP; sign-in 5/min; other auth 20/min            |
| Forgery    | `common/http/origin-check.ts`                                 | Writes: Origin must be `SITE_ORIGIN`; bodies must be JSON   |
| Headers    | helmet                                                        | HSTS, nosniff, frame-ancestors none, …                      |
| Visibility | `common/publishing/visibility.ts`                             | `liveWhere(now)`: the only definition of "public"           |
| Health     | `GET /api/health`                                             | Runs `SELECT 1`                                             |

### 4.3 Endpoints

Public controllers are read-only and return **live** items only. Admin controllers are separate classes under `/api/admin`, so drafts can't leak through a forgotten condition.

| Method                      | Route                                             | Auth    | Notes                                                           |
| --------------------------- | ------------------------------------------------- | ------- | --------------------------------------------------------------- |
| GET                         | `/api/health`                                     |         |                                                                 |
| GET                         | `/api/projects`                                   |         | `?type&tech&q&featured&page&limit` (`tech`: slugs, match all)   |
| GET                         | `/api/projects/counts`                            |         | Live projects per type                                          |
| GET                         | `/api/projects/:slug`                             |         | Adds key results, `hasAiSummary`, the live series in part order |
| GET                         | `/api/posts`                                      |         | `?tech&q&project&page&limit`                                    |
| GET                         | `/api/posts/:slug`                                |         | Adds `hasAiSummary` and `series` (part N of M, previous/next)   |
| GET                         | `/api/{projects,posts}/:slug/ai-summary`          |         | The saved summary, loaded on click                              |
| GET                         | `/api/categories[/:slug]`                         |         | With live counts; empty categories hidden                       |
| GET                         | `/api/redirects/:entity/:slug`                    |         | New slug for an old one                                         |
| GET / POST                  | `/api/admin/{projects,posts}`                     | session | `?state=draft\|scheduled\|live&q`                               |
| GET / PATCH / DELETE        | `/api/admin/{projects,posts}/:id`                 | session | Deleting a project deletes its series posts and lists them      |
| POST                        | `/api/admin/{projects,posts}/:id/visibility`      | session | `{ action: draft \| publish \| schedule, publishAt? }`          |
| GET / POST / PATCH / DELETE | `/api/admin/categories[/:id]`, POST `…/:id/merge` | session | Deleting a category in use → 409; merge instead                 |

| GET | `/api/auth/providers`, `/api/auth/google`, `/api/auth/google/callback` | | Google sign-in (section 4.5) |
| POST | `/api/auth/login`, `/api/auth/logout`, `/api/auth/logout-all`, `/api/auth/password` | login: none | |
| GET / DELETE | `/api/auth/me`, `/api/auth/sessions[/:id]` | session | |
| GET | `/api/admin/audit-log` | session | |

List responses use the `Paginated<T>` envelope: `{ items, page, limit, total, totalPages }`.

### 4.4 Data model

| Table          | Purpose                 | Notes                                                                                        |
| -------------- | ----------------------- | -------------------------------------------------------------------------------------------- |
| `Category`     | Technologies            | `slug`, `name` unique; `group` (Language, Frontend, …); many-to-many with projects and posts |
| `Project`      | Projects                | `type` Professional/Personal (+ `company`); `highlights`; `aiSummary`; publishing fields     |
| `Post`         | Blog posts              | Optional `projectId` + `seriesOrder` (unique per project; cascade delete); publishing fields |
| `SlugRedirect` | Old slugs of live items | Written in the same transaction as the slug change                                           |

Publishing fields (projects and posts): `status` DRAFT/PUBLISHED, `publishedAt` (UTC), `notifySubscribers`, `launchedAt`, `previewVersion`.

Rules:

- State is derived, never stored: **draft** (`DRAFT`), **scheduled** (`PUBLISHED`, future `publishedAt`), **live** (`PUBLISHED`, past `publishedAt`). `deriveState` and `applyPublishAction` live in `packages/shared` and are unit-tested.
- Visibility changes only through `/visibility`: publish now (a live item keeps its date), schedule (at least 2 minutes ahead; not for live items), or back to draft (cancel schedule / unpublish). Field edits never change visibility.
- Partial updates only touch the fields sent: create schemas carry the defaults, update schemas don't (Zod 4 would otherwise fill defaults into missing fields).
- A professional project needs a company; a part number needs a project. Both are checked on the merged record for updates.
- Reading time is derived from content (220 wpm, code blocks ignored), not stored.

### 4.5 Authentication

- **One admin, no sign-up.** `npm run admin:create -w api` asks for a username, a password, the Google email allowed to sign in, and an alert email.
- **Google (primary, one click):** `/api/auth/google` → Google → `/api/auth/google/callback`. OpenID Connect code flow with PKCE, `state` and `nonce` (kept in a signed, 10-minute cookie); `openid-client` verifies the ID token. The first sign-in must come from the configured, verified email, and then Google's permanent `sub` is stored; after that only that `sub` is accepted. Without `GOOGLE_CLIENT_ID`/`SECRET`, `/api/auth/providers` reports Google as off.
- **Password (backup):** argon2id; at least 16 characters, not containing the username. Unknown usernames are checked against a dummy hash, so every failure costs the same and says "Invalid credentials". The 5th failure within 15 minutes locks the account for 15 minutes (423).
- **Sessions:** 32 random bytes in an `HttpOnly`, `SameSite=Lax` cookie (`__Host-session` + `Secure` on HTTPS); only the SHA-256 is stored. Idle timeout 7 days (sliding, written at most once a minute), absolute 30 days. A new token at every sign-in; sign out, sign out everywhere, revoke one session; a password change ends the other sessions.
- **One origin:** the website rewrites `/api/auth/*` to the API, so the cookie is first-party. Express `trust proxy` (`TRUST_PROXY`) lets rate limits and the audit log see the real client IP.

## 5. Website (`apps/web`)

### 5.1 Data and caching

- All reads go through `lib/content.ts`. Each function is `'use cache'` + `cacheLife('minutes')` + `cacheTag(...)`.
- `next build` prerenders every page from API data, so **the API must be running during a build**.
- Visitors receive the saved HTML. When it is a few minutes old, the next request still gets it instantly and triggers a background refresh (stale-while-revalidate). Nobody waits for a rebuild.
- An open page does not update itself. New content appears on the next load (today: within minutes).

### 5.2 Routes

| URL                                           | Rendering                                                  | Content                                                                   |
| --------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| `/`                                           | Static (cached)                                            | Availability banner, hero, skills, featured projects, latest posts        |
| `/projects`                                   | Static shell; results stream in (they read `searchParams`) | All / Professional / Personal tabs, technology filter, search as you type |
| `/projects/[slug]`                            | Prerendered for known slugs; unknown slugs stream in       | Key results, AI summary, case study with table of contents, series        |
| `/blog`                                       | Like `/projects`                                           | Technology filter and search                                              |
| `/blog/[slug]`                                | Like `/projects/[slug]`                                    | TL;DR, AI summary, table of contents, reading progress, series navigation |
| `/tech/[slug]`                                | Prerendered per category                                   | Projects and posts using one technology                                   |
| `/about`, `/contact`                          | Static (`content/site.ts`)                                 | Bio, experience, skills / email (mail app + Copy), LinkedIn, GitHub       |
| `/rss.xml`, `/sitemap.xml`                    | Static (cached)                                            | 20 latest posts / every public URL                                        |
| `opengraph-image` (root, project, post, tech) | Generated on request                                       | 1200×630 link-preview images (`lib/og.tsx`)                               |

- Filters live in the URL (`?type=professional&tech=kafka,nestjs&q=saas`), so a filtered view can be shared. Selecting several technologies narrows the results (AND).
- `/blog/tags/:tag` redirects (308) to `/tech/:tag` (`next.config.ts`). A renamed project or post redirects from its old slug (`permanentRedirect` after `/api/redirects`).
- The browser's only direct API call is the AI summary: `next.config.ts` rewrites `/api/{projects,posts}/:slug/ai-summary` to the API, so the browser stays on the site's origin.

Dynamic routes await `params` and `searchParams` inside `<Suspense>`. An unknown slug renders the not-found UI with `noindex`, but HTTP status 200 (a side effect of streaming).

### 5.3 UI

- Tailwind CSS 4; theme colours as CSS variables in `app/globals.css`; dark mode follows the OS.
- **Markdown** (`components/markdown/`): one pipeline (`lib/markdown/plugins.ts`) for every long-form text: GitHub-Flavoured Markdown, GitHub-style callouts (`> [!NOTE]`), heading anchors, figures with captions, external-link markers, scrollable tables. Raw HTML stays disabled. Code is highlighted by **Shiki on the server** (light and dark themes, language label, Copy button); the renderer is a `'use cache'` component, so each text is highlighted once.
- **Table of contents** from H2/H3 (`lib/markdown/headings.ts`, same ids as `rehype-slug`) when there are at least 3: a sticky sidebar from 1280 px, a collapsible box below. Posts also get a reading progress bar.
- **AI summary** (`components/reading/ai-summary.tsx`): fetched on click, at least 700 ms of "thinking" (pulsing sparkle and shimmering skeleton), then a word-by-word reveal. With reduced motion the text appears at once.

## 6. Content management (today)

- **Static content** (name, bios, experience, skills, contact, availability banner) lives in `apps/web/src/content/site.ts`. Home, About and Contact never call the API for it. The contact email comes from the `CONTACT_EMAIL` environment variable.
- `apps/api/prisma/seed.ts` holds the starting categories, projects and post. It is idempotent: upsert by slug.
- Projects, posts and categories: the admin API with a session cookie, until the admin UI arrives.

## 7. Tooling

| Concern | Tool                                                                                 |
| ------- | ------------------------------------------------------------------------------------ |
| Tests   | Vitest: unit (`*.spec.ts`), e2e (`test/*.e2e-spec.ts`, needs DB)                     |
| Lint    | oxlint (api), ESLint (web)                                                           |
| Format  | Prettier (root config)                                                               |
| Types   | TypeScript strict everywhere; `npm run typecheck -w web` generates route types first |
| Commits | Conventional Commits, scopes `web` / `api` / `shared`                                |

## 8. Known limitations

| Limitation                                | Planned fix                               |
| ----------------------------------------- | ----------------------------------------- |
| New content takes minutes to appear       | Spec 001: on-demand cache refresh on save |
| Build needs a running API                 | Deployment concern, out of scope          |
| Unknown slugs return 200 (with `noindex`) | Accepted trade-off of streaming           |
