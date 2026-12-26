# Architecture

> **Status:** describes the system **as it is today**. Keep it in sync with the code: when a spec in [`specs/`](specs/) is implemented, update this file in the same change.
>
> Last updated: 2026-12-05 ([Spec 001](specs/001-admin-cms.md) phases 1–6: categories, publishing states, series, static pages, public site, reading experience, authentication, admin UI, media, scheduling, preview links, newsletter and email).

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
     S3 (private bucket): images and the resume. Locally: RustFS on port 59000.

     packages/shared: Zod schemas + TypeScript types, imported by both apps
```

Principles:

- **Pages are rendered on the server.** The Next.js server fetches data, renders HTML and sends finished pages. Good for first-load speed and for search engines and link previews. The browser only calls the API through the site's own origin (sign-in, AI summary, `/media`, `/resume`), and uploads files straight to S3 with presigned forms.
- **Only the API touches the database.**
- **One contract.** `packages/shared` defines every request and response shape. The API validates input with it; the web app uses its types. A change on one side shows up as a type error on the other.
- **Short form + long form.** Every project has a `summary` and a Markdown case study (`content`); every post has an `excerpt` (TL;DR) and Markdown `content`.

## 2. Repository layout

```
portfolio/
├─ package.json            workspace root, scripts that run all apps
├─ docker-compose.yml      local Postgres, S3 (RustFS) and email catcher (Mailpit)
├─ CLAUDE.md               conventions for humans and AI agents
├─ docs/                   this file + specs
├─ packages/shared/src/    common · publishing · category · project · post · redirect · ai-summary · auth · media · preview · newsletter · cache-tags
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
│  ├─ src/{categories,projects,posts,milestones,redirects}/   feature modules
│  ├─ src/auth/            sign-in (Google, password), sessions, guard
│  ├─ src/audit/           audit log
│  ├─ src/media/           S3 storage, uploads, /media and /resume redirects
│  ├─ src/launch/          launch processor (scheduled items going live) + website cache refresh
│  ├─ src/preview/         private preview links
│  ├─ src/email/           outbox, sender (SMTP or SES), React Email templates
│  ├─ src/newsletter/      subscribers, double opt-in, announcements
│  ├─ scripts/             create-admin.ts (npm run admin:create)
│  └─ test/                e2e tests
└─ apps/web/src/
   ├─ app/(site)/          public pages (with the site header and footer)
   ├─ app/admin/           admin: login and (panel)/ pages
   ├─ app/internal/        /internal/revalidate (called by the API)
   ├─ components/          reusable UI; admin/ for the admin
   └─ lib/                 content.ts (data) · api-client.ts · admin/ (API client, Server Actions, uploads)
```

## 3. Request lifecycle

A visitor opens `/projects/multi-tenant-onboarding-saas`:

1. Next.js matches `app/(site)/projects/[slug]/page.tsx`.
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

| Concern    | Where                                                         | Behaviour                                                                                                                                                              |
| ---------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Config     | `src/config/env.ts`                                           | Zod-validated at startup; app refuses to boot on bad config                                                                                                            |
| Validation | `StandardSchemaValidationPipe` (global) + `@Body({ schema })` | 400 with one message per field                                                                                                                                         |
| DB errors  | `common/filters/prisma-exception.filter.ts`                   | P2002 → 409, P2025 → 404, others → generic 500                                                                                                                         |
| Admin auth | `@AdminOnly()` → `SessionGuard` (+ 120 req/min)               | Session cookie required (section 4.5)                                                                                                                                  |
| Audit      | `@Audited({ entity, action })` → `AuditInterceptor`           | Logs successful admin writes with user, IP and browser                                                                                                                 |
| Rate limit | `@nestjs/throttler` (global guard)                            | 300/min per IP; sign-in 5/min; other auth 20/min. The website's server requests (`x-internal-secret`, `common/http/internal-request.ts`) are exempt: they share one IP |
| Forgery    | `common/http/origin-check.ts`                                 | Writes: Origin must be `SITE_ORIGIN`; bodies must be JSON                                                                                                              |
| Headers    | helmet                                                        | HSTS, nosniff, frame-ancestors none, …                                                                                                                                 |
| Visibility | `common/publishing/visibility.ts`                             | `liveWhere(now)`: the only definition of "public"                                                                                                                      |
| Health     | `GET /api/health`                                             | Runs `SELECT 1`                                                                                                                                                        |

### 4.3 Endpoints

Public controllers are read-only and return **live** items only. Admin controllers are separate classes under `/api/admin`, so drafts can't leak through a forgotten condition.

| Method                      | Route                                                        | Auth    | Notes                                                                     |
| --------------------------- | ------------------------------------------------------------ | ------- | ------------------------------------------------------------------------- |
| GET                         | `/api/health`                                                |         |                                                                           |
| GET                         | `/api/projects`                                              |         | `?type&tech&q&featured&page&limit` (`tech`: slugs, match all)             |
| GET                         | `/api/projects/counts`                                       |         | Live projects per type                                                    |
| GET                         | `/api/projects/:slug`                                        |         | Adds key results, `hasAiSummary`, the live series in part order           |
| GET                         | `/api/posts`                                                 |         | `?tech&q&project&page&limit`                                              |
| GET                         | `/api/posts/:slug`                                           |         | Adds `hasAiSummary` and `series` (part N of M, previous/next)             |
| GET                         | `/api/{projects,posts}/:slug/ai-summary`                     |         | The saved summary, loaded on click                                        |
| GET                         | `/api/categories[/:slug]`                                    |         | With live counts; empty categories hidden                                 |
| GET                         | `/api/redirects/:entity/:slug`                               |         | New slug for an old one                                                   |
| GET                         | `/api/milestones`                                            |         | Every milestone, newest first                                             |
| POST                        | `/api/views`                                                 |         | `{ path, referrer }` page-view beacon; always 204; bots skipped; 60/min   |
| GET                         | `/api/admin/views?days=`                                     | session | Totals, a daily series, top 20 pages and referring sites                  |
| GET / POST                  | `/api/admin/{projects,posts}`                                | session | `?state=draft\|scheduled\|live&q`                                         |
| GET / PATCH / DELETE        | `/api/admin/{projects,posts}/:id`                            | session | Deleting a project deletes its series posts and lists them                |
| POST                        | `/api/admin/{projects,posts}/:id/visibility`                 | session | `{ action: draft \| publish \| schedule, publishAt? }`                    |
| GET / POST / PATCH / DELETE | `/api/admin/categories[/:id]`, POST `…/:id/merge`            | session | Deleting a category in use → 409; merge instead                           |
| GET / POST / PATCH / DELETE | `/api/admin/milestones[/:id]`                                | session | The date is stored as a day (UTC midnight)                                |
| POST                        | `/api/admin/{projects,posts}/:id/preview-link[/revoke]`      | session | A signed 7-day link / bump `previewVersion` to revoke all                 |
| GET                         | `/api/preview/:entity/:id?token=`                            |         | The saved draft/scheduled item if the token is valid; `no-store`          |
| POST                        | `/api/admin/media/uploads`, `/api/admin/media/:id/complete`  | session | Presigned S3 POST, then a check that S3 has the file                      |
| GET / PATCH / DELETE        | `/api/admin/media[/:id]`                                     | session | `?kind=IMAGE\|RESUME`; PATCH edits alt text                               |
| GET                         | `/api/media/*key`                                            |         | 302 to a 1-hour presigned GET; `Cache-Control: max-age=600`               |
| POST                        | `/api/newsletter/subscribe`                                  |         | `{ email, website }` (honeypot); always 202; 5/hour per IP                |
| POST                        | `/api/newsletter/confirm`, `/api/newsletter/unsubscribe`     |         | `{ token }`; confirm is single-use, 48 hours                              |
| POST                        | `/api/newsletter/unsubscribe/one-click?token=`               |         | RFC 8058 one-click (form-encoded POST from mail clients)                  |
| POST                        | `/api/admin/{projects,posts}/:id/test-email`                 | session | The announcement, to the owner only, subject `[TEST]`                     |
| GET / DELETE                | `/api/admin/subscribers[/:id]`, `…/counts`, `…/export` (CSV) | session |                                                                           |
| GET                         | `/api/admin/emails`                                          | session | The outbox: queued, sent, failed                                          |
| GET                         | `/api/resume`, `/api/resume/info`                            |         | 302 to the newest resume (inline, friendly filename) / whether one exists |

| GET | `/api/auth/providers`, `/api/auth/google`, `/api/auth/google/callback` | | Google sign-in (section 4.5) |
| POST | `/api/auth/login`, `/api/auth/logout`, `/api/auth/logout-all`, `/api/auth/password` | login: none | |
| GET / DELETE | `/api/auth/me`, `/api/auth/sessions[/:id]` | session | |
| GET | `/api/admin/audit-log` | session | |

List responses use the `Paginated<T>` envelope: `{ items, page, limit, total, totalPages }`.

### 4.4 Data model

| Table                         | Purpose                 | Notes                                                                                        |
| ----------------------------- | ----------------------- | -------------------------------------------------------------------------------------------- |
| `Category`                    | Technologies            | `slug`, `name` unique; `group` (Language, Frontend, …); many-to-many with projects and posts |
| `Project`                     | Projects                | `type` Professional/Personal (+ `company`); `highlights`; `aiSummary`; publishing fields     |
| `Post`                        | Blog posts              | Optional `projectId` + `seriesOrder` (unique per project; cascade delete); publishing fields |
| `SlugRedirect`                | Old slugs of live items | Written in the same transaction as the slug change                                           |
| `Milestone`                   | Journey milestones      | `date` (a day), `kind` (Role, Promotion, Award, Talk, …), `title`, `description`, `url`      |
| `PageView`, `ReferrerView`    | View counts             | Per day: `(path, day)` and `(host, day)` → `views`. No cookies, IPs or user agents stored    |
| `Media`                       | Files in S3             | `kind` IMAGE/RESUME, server-generated `key`, `status` PENDING→READY, size, dimensions, alt   |
| `User`, `Session`, `AuditLog` | Sign-in                 | See 4.5                                                                                      |
| `Subscriber`                  | Newsletter              | `email`, `status` PENDING/ACTIVE/UNSUBSCRIBED, consent time and IP, confirmation token hash  |
| `EmailOutbox`                 | Every email sent        | Unique `dedupeKey`, template + payload, status QUEUED/SENT/FAILED, attempts, next attempt    |

Projects and posts have an optional `coverImageId` (deleting the image clears it).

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
- **API tokens (for scripts):** `POST /api/auth/token` with the username and password returns a token for `Authorization: Bearer <token>`, which `SessionGuard` accepts in place of the cookie. It is a session row with method `api`: same password checks, lockout, throttle (5/min) and alert email; expiry 1–365 days (default 90) and no idle timeout. Listed and revocable under Security; a password change or sign-out everywhere revokes it too. Browsers never send it automatically, so the forgery checks don't apply.
- **One origin:** the website rewrites `/api/auth/*` to the API, so the cookie is first-party. Express `trust proxy` (`TRUST_PROXY`) lets rate limits and the audit log see the real client IP.

### 4.6 Media (S3)

- The bucket is private. **Uploads** never pass through the API: the admin's browser asks for a presigned POST (5 minutes; its policy pins the key, content type and size), sends the file to S3, then calls `complete`, which checks the object with `HEAD`. Images are resized to 2000 px and converted to WebP in the browser first. SVG is never accepted.
- **Downloads** use stable paths (`/media/images/2026/12/<uuid>.webp`) stored in content. The API redirects each request to a fresh presigned URL, so cached pages and emails never break.
- Abandoned uploads (PENDING for a day) are removed daily at 03:00.
- In development the API creates the local bucket and its CORS rule on startup.

### 4.7 Going live and cache refresh

- `LaunchService` runs every minute (`@nestjs/schedule`, off when `JOBS_ENABLED=false`) and right after "Publish now". For each item that is live but has no `launchedAt`, it claims it with a conditional update (so two runs never launch it twice), records `LAUNCHED`, calls its listeners (the newsletter, Phase 6) and then asks the website to refresh: `POST {WEB_INTERNAL_URL}/internal/revalidate` with the shared `INTERNAL_SECRET` in `x-internal-secret`. The website sends the same header on its own server-side API requests, which exempts them from per-IP rate limits (they all come from one IP).
- `launchedAt` is set once and never cleared: unpublishing and republishing never announces again.

### 4.8 Preview links

`/preview/{post|project}/<id>?token=<expiry>.<hmac>`: an HMAC-SHA256 (`PREVIEW_TOKEN_SECRET`) of the entity, id, `previewVersion` and expiry (7 days). Nothing is stored; "Revoke links" bumps `previewVersion`.

### 4.9 Newsletter and email

- **Double opt-in:** subscribe → confirmation email with a random token (only its SHA-256 is stored; 48 hours; single use) → the confirm page's **button** (email scanners open links, so opening alone does nothing) → ACTIVE + welcome email. The reply to `subscribe` is the same for every address; a filled honeypot is ignored; at most one confirmation per address per 10 minutes; unconfirmed addresses are deleted after 7 days.
- **Unsubscribe:** every newsletter email links to `/newsletter/unsubscribe?token=` (`<id>.<HMAC>` with `NEWSLETTER_TOKEN_SECRET`) and carries `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Unsubscribed addresses are kept so they're never emailed again.
- **Announcements:** a launch listener queues one email per active subscriber when a post or project first goes live (if "Email subscribers" is on), keyed `announce:<entity>:<id>:sub:<id>`. The email is a teaser: cover, title, TL;DR or summary, and a link.
- **Sign-in alert:** every successful password sign-in emails the owner.
- **Outbox:** everything is queued in `EmailOutbox` first; a job sends due emails every 10 seconds in batches of 20 and retries failures after 1 m, 5 m, 30 m, 2 h and 12 h before marking them FAILED. `EmailSender` is one interface with a nodemailer transport chosen by `EMAIL_PROVIDER`: `smtp` (Mailpit, inbox at http://localhost:8025) or `ses` (Amazon SES v2 with the server's IAM role). From `newsletter@ritviksaran.dev`, Reply-To `hello@ritviksaran.dev`.
- **Templates** are React Email components in `src/email/templates/` (HTML + plain text).

## 5. Website (`apps/web`)

### 5.1 Data and caching

- All public reads go through `lib/content.ts`. Each function is `'use cache'` + `cacheLife('minutes')` + `cacheTag(...)` with the tags in `packages/shared/src/cache-tags.ts`.
- `next build` prerenders every page from API data, so **the API must be running during a build**.
- Visitors receive the saved HTML, so traffic barely reaches the API. When it is a few minutes old, the next request still gets it instantly and triggers a background refresh (stale-while-revalidate).
- The website's server sends `INTERNAL_SECRET` in `x-internal-secret` on every API request (`lib/internal.ts`), so a burst of visitors never trips the API's per-IP limits.
- **On-demand refresh:** saving in the admin calls `updateTag` in the Server Action (the change is visible on the next load); a scheduled item going live makes the API call `/internal/revalidate`, which calls `revalidateTag(tag, { expire: 0 })`. `cacheLife('minutes')` is the safety net if that call fails.

### 5.2 Routes

| URL                                              | Rendering                                                  | Content                                                                                                                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                              | Static (cached)                                            | Availability banner, hero, impact numbers, featured projects, Now, latest posts, skills                                                                                     |
| `/projects`                                      | Static shell; results stream in (they read `searchParams`) | All / Professional / Personal tabs, technology filter, search as you type                                                                                                   |
| `/projects/[slug]`                               | Prerendered for known slugs; unknown slugs stream in       | Key results, AI summary, case study with table of contents, series                                                                                                          |
| `/blog`                                          | Like `/projects`                                           | Technology filter and search                                                                                                                                                |
| `/blog/[slug]`                                   | Like `/projects/[slug]`                                    | TL;DR, AI summary, table of contents, reading progress, series navigation                                                                                                   |
| `/tech/[slug]`                                   | Prerendered per category                                   | Projects and posts using one technology                                                                                                                                     |
| `/journey`                                       | Static (cached)                                            | Now section, then a timeline by year (`lib/journey.ts`): live projects, live posts, milestones, roles and education from `content/site.ts`; filtered by kind in the browser |
| `/about`, `/contact`                             | Static (`content/site.ts`)                                 | Bio, experience, skills / email (mail app + Copy), LinkedIn, GitHub                                                                                                         |
| `/rss.xml`, `/sitemap.xml`                       | Static (cached)                                            | 20 latest posts / every public URL                                                                                                                                          |
| `/robots.txt`                                    | Static                                                     | Disallows `/admin`, `/preview`, `/newsletter`, `/api`, `/internal`                                                                                                          |
| `opengraph-image` (root, project, post, tech)    | Generated on request                                       | 1200×630 link-preview images (`lib/og.tsx`); the cover image instead, if set                                                                                                |
| `/preview/[entity]/[id]?token=`                  | Dynamic, `noindex`, never cached                           | A draft or scheduled item with a "not published yet" banner                                                                                                                 |
| `/newsletter/confirm`, `/newsletter/unsubscribe` | Dynamic, `noindex`                                         | A button that confirms or unsubscribes (with a subscribe-again form)                                                                                                        |
| `/media/*`, `/resume`                            | Rewritten to the API                                       | Redirects to short-lived S3 URLs                                                                                                                                            |
| `/admin/login`                                   | Static shell                                               | Google button (if configured) and password form                                                                                                                             |
| `/admin/*`                                       | Dynamic (reads the session cookie)                         | Dashboard, views, projects, posts, technologies, milestones, media, subscribers, resume, security                                                                           |

- Filters live in the URL (`?type=professional&tech=kafka,nestjs&q=saas`), so a filtered view can be shared. Selecting several technologies narrows the results (AND).
- `/blog/tags/:tag` redirects (308) to `/tech/:tag` (`next.config.ts`). A renamed project or post redirects from its old slug (`permanentRedirect` after `/api/redirects`).
- `next.config.ts` rewrites `/api/auth/*`, `/api/newsletter/*`, `/api/views`, `/api/{projects,posts}/:slug/ai-summary`, `/media/*` and `/resume` to the API, so the browser stays on the site's origin. In production Caddy routes `/api/*` straight to the API.

Dynamic routes await `params` and `searchParams` inside `<Suspense>`. An unknown slug renders the not-found UI with `noindex`, but HTTP status 200 (a side effect of streaming).

### 5.3 UI

- Tailwind CSS 4; theme colours as CSS variables in `app/globals.css`. **Light/dark toggle** in the header (`components/theme-toggle.tsx`): an inline script in `app/layout.tsx` sets `data-theme` on `<html>` before the first paint (the saved choice, else the OS setting, following OS changes until a choice is saved), so there's no flash. The `dark:` variant, Shiki and diagrams key off `data-theme`; without JavaScript the colours still follow the OS.
- **Project art:** a project without a cover image gets a generated banner (`components/project-art.tsx`), a small node graph whose colours come from a hash of the slug, so it never changes between renders.
- **Markdown** (`components/markdown/`): one pipeline (`lib/markdown/plugins.ts`) for every long-form text: GitHub-Flavoured Markdown, GitHub-style callouts (`> [!NOTE]`), heading anchors, figures with captions, external-link markers, scrollable tables. Raw HTML stays disabled. Code is highlighted by **Shiki on the server** (light and dark themes, language label, Copy button); the renderer is a `'use cache'` component, so each text is highlighted once.
- **Diagrams:** a ` ```mermaid ` block becomes `<figure data-mermaid>` (`lib/markdown/remark-mermaid.ts`), and `lib/markdown/rehype-mermaid.ts` renders it on the server with Mermaid (one light and one dark SVG, swapped by CSS). It runs inside the cached renderer, so visitors get static SVG and no diagram JavaScript. A diagram that fails to parse shows its code and the error. The editor preview draws diagrams in the browser instead (`components/admin/diagram-preview.tsx`), and the project editor has a **Case study outline** button.
- **Search** (`components/search-dialog.tsx`): a button in the header, or Ctrl/⌘+K or `/` from anywhere. The first open downloads `/search-index.json` (live projects, posts and technologies plus the main pages; cached 5 minutes) and every keystroke filters it in the browser (`lib/search.ts`: every word must match; title matches rank first).
- **Reading on:** a post ends with **Keep reading**, the 3 posts sharing the most technologies (series neighbours excluded, newest first on ties). The blog shows a **Start here** box with the posts listed in `content/site.ts` (`startHere`), once there are more than 3 posts and no filter is set.
- **View counts** (`components/view-beacon.tsx`, in the site layout): each page view sends `navigator.sendBeacon('/api/views')` with the path, and `document.referrer` on the first page of a visit only. Automated browsers (`navigator.webdriver`) and bot user agents aren't counted; `/preview` and `/newsletter` are skipped. The API keeps per-day counts and the referrer's host name only. The admin's **Views** page shows the total, a daily bar chart (with a table view), top pages and referring sites for 7, 30 or 90 days.
- **Table of contents** from H2/H3 (`lib/markdown/headings.ts`, same ids as `rehype-slug`) when there are at least 3: a sticky sidebar from 1280 px, a collapsible box below. Posts also get a reading progress bar.
- **Skills with evidence** (`components/skill-groups.tsx`, Home and About): a skill from `content/site.ts` that matches a technology with live projects or posts (by name or slug, ignoring case and punctuation) links to `/tech/[slug]` and shows how many; the others stay plain.
- **Accessibility:** a "Skip to content" link to `#main`, a focus ring on every interactive element (`:focus-visible`), and animations off with `prefers-reduced-motion`.
- **Security headers** (`next.config.ts`, every route): a static Content Security Policy (no nonces, so pages stay statically cached; `'unsafe-inline'` scripts for Next's hydration; images from any https host and the S3 origin `S3_PUBLIC_ORIGIN`; uploads to that origin; no framing, no plugins, forms to this origin only), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`. When `NEXT_PUBLIC_SITE_URL` is https it also sends HSTS and `upgrade-insecure-requests`. These values are read at build time.
- **AI summary** (`components/reading/ai-summary.tsx`): fetched on click, at least 700 ms of "thinking" (pulsing sparkle and shimmering skeleton), then a word-by-word reveal. With reduced motion the text appears at once.

### 5.4 Admin

- Pages under `app/admin/(panel)/` read the session in a `<Suspense>` boundary and call the API through `lib/admin/api.ts`, which forwards the browser's cookie (plus its user agent and IP for the audit log). A 401 redirects to `/admin/login`.
- Every change goes through a Server Action in `lib/admin/actions.ts`, which calls the API and then `updateTag` for the content tags. Errors from the API come back as `{ ok: false, error }` and are shown in the form.
- **Editor** (`components/admin/content-editor.tsx`, shared by projects and posts): Markdown with a toolbar and live preview (same pipeline as the site, without Shiki), images by paste, drop or button, slug filled from the title, technologies, cover picker, series fields, AI summary counter, autosave to `localStorage` with "Restore", and a publishing panel (publish now, schedule in the browser's time zone, unpublish, preview links, delete). Posts also have **Copy for Medium / Hashnode** (absolute links plus an "Originally published at" footer). Posts can be **imported from Markdown with front matter** (`.md` file or paste; `lib/post-import.ts`): title, slug, TL;DR, technologies (matched by name or slug, unknown ones listed), AI summary, canonical URL and the article. The format and a prompt for AI are in [writing-guide.md](writing-guide.md). Editors render only in the browser (`ClientOnly`) because they depend on the time zone and local storage.

## 6. Content management

- **Static content** (name, headline and hook, impact numbers, the "Now" section, bios, experience, skills, contact, an optional availability banner) lives in `apps/web/src/content/site.ts`. Home, About and Contact never call the API for it. The contact email comes from the `CONTACT_EMAIL` environment variable.
- `apps/api/prisma/seed.ts` holds the starting categories, projects and post. It is idempotent: upsert by slug.
- Projects, posts, technologies, images and the resume: the admin at `/admin`.

## 7. Tooling

| Concern | Tool                                                                                 |
| ------- | ------------------------------------------------------------------------------------ |
| Tests   | Vitest: unit (`*.spec.ts`), e2e (`test/*.e2e-spec.ts`, needs DB)                     |
| Lint    | oxlint (api), ESLint (web)                                                           |
| Format  | Prettier (root config)                                                               |
| Types   | TypeScript strict everywhere; `npm run typecheck -w web` generates route types first |
| Commits | Conventional Commits, scopes `web` / `api` / `shared`                                |

## 8. Known limitations

| Limitation                                | Planned fix                      |
| ----------------------------------------- | -------------------------------- |
| Build needs a running API                 | Deployment concern, out of scope |
| Unknown slugs return 200 (with `noindex`) | Accepted trade-off of streaming  |
