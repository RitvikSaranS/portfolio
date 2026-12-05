# Portfolio & Blog

A personal site that shows **what I build and how I think**: projects with case studies, writing with a TL;DR, and an about page with the full story.

Every piece of content has a **short form** (a card or TL;DR) and a **long form** (a case study or article), so visitors can skim or go deep.

## Architecture

Full details: [docs/architecture.md](docs/architecture.md). Planned work: [docs/specs/](docs/specs/).

```
apps/web   Next.js 16 (App Router, Cache Components, Tailwind CSS 4)   → http://localhost:3001
apps/api   NestJS 12 + Prisma 7 + PostgreSQL                          → http://localhost:4000/api
packages/shared   Zod schemas + TypeScript types used by both apps
```

```
Browser ─▶ Next.js (prerendered + cached, refreshed every few minutes)
                │  server-side fetch
                ▼
           NestJS API ─▶ PostgreSQL
                ▲
     packages/shared (one contract for both sides)
```

**API layering** (the same for every feature):

| Layer      | File              | Responsibility                                   |
| ---------- | ----------------- | ------------------------------------------------ |
| Controller | `*.controller.ts` | HTTP routes, input validation via shared schemas |
| Service    | `*.service.ts`    | Business rules (publishing, not-found)           |
| Repository | `*.repository.ts` | The only code that talks to Prisma               |
| Mapper     | `*.mapper.ts`     | Database row → public response shape             |

## Getting started

Requirements: Node.js 22+, Docker.

```bash
npm install                      # installs all workspaces, generates the Prisma client
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

npm run db:up                    # Postgres in Docker on host port 54320
npm run db:migrate -w api        # apply the schema
npm run db:seed -w api           # starter content (placeholders: replace with yours)

npm run dev                      # shared (watch) + API + web together
```

Open http://localhost:3001.

## Writing content

Reads are public. Writes need the `x-api-key` header (the `ADMIN_API_KEY` from `apps/api/.env`).

```bash
# Publish a post (publishedAt is stamped automatically on first publish)
curl -X POST http://localhost:4000/api/posts \
  -H "x-api-key: $ADMIN_API_KEY" -H "content-type: application/json" \
  -d '{
    "slug": "my-first-post",
    "title": "My First Post",
    "excerpt": "The one-paragraph TL;DR.",
    "content": "## Markdown body\n\nThe full article.",
    "tags": ["career"],
    "status": "PUBLISHED",
    "mediumUrl": "https://medium.com/@you/my-first-post"
  }'
```

| Method | Route                 | Auth | Notes                                |
| ------ | --------------------- | ---- | ------------------------------------ |
| GET    | `/api/health`         |      | Database connectivity                |
| GET    | `/api/profile`        |      | Profile + experience timeline        |
| PUT    | `/api/profile`        | key  |                                      |
| GET    | `/api/projects`       |      | `?featured=true&page=1&limit=10`     |
| GET    | `/api/projects/:slug` |      |                                      |
| POST   | `/api/projects`       | key  |                                      |
| PATCH  | `/api/projects/:slug` | key  |                                      |
| DELETE | `/api/projects/:slug` | key  |                                      |
| GET    | `/api/posts`          |      | Published only. `?tag=nextjs&page=1` |
| GET    | `/api/posts/:slug`    |      | Published only                       |
| POST   | `/api/posts`          | key  | `status: DRAFT \| PUBLISHED`         |
| PATCH  | `/api/posts/:slug`    | key  |                                      |
| DELETE | `/api/posts/:slug`    | key  |                                      |

Request bodies are validated against the schemas in [`packages/shared/src`](packages/shared/src). Invalid input returns `400` with one message per field.

**Cross-posting to Medium/Hashnode:** set `mediumUrl` / `hashnodeUrl` to show "Also published on" links. If the original lives elsewhere, set `canonicalUrl` so search engines credit the right copy.

**Freshness:** the site caches API responses for a few minutes (`cacheLife('minutes')`), so new content appears shortly after you publish it, with no redeploy.

## Scripts

| Command                    | What it does                                 |
| -------------------------- | -------------------------------------------- |
| `npm run dev`              | Run everything in watch mode                 |
| `npm run build`            | Build shared → api → web (API must be up)    |
| `npm run lint`             | Lint all workspaces                          |
| `npm test`                 | Unit tests (API)                             |
| `npm run test:e2e -w api`  | End-to-end API tests (needs the database)    |
| `npm run typecheck -w web` | Generate route types and type-check the site |
| `npm run db:studio -w api` | Browse the database in Prisma Studio         |
| `npm run format`           | Prettier over the repo                       |

> `next build` prerenders pages from the API, so the API (and database) must be running during a web build.

## Commit convention

[Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`

- types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `style`, `build`, `ci`
- scopes: `web`, `api`, `shared` (omit for repo-wide changes)
- One logical change per commit; the body explains _why_.

## Roadmap ideas

- Admin UI (login + Markdown editor) instead of curl
- On-demand revalidation (`revalidateTag`) when content changes
- RSS feed, OG images, view counts
- CRUD endpoints for experience entries
