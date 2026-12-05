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
# then set COOKIE_SECRET in apps/api/.env (see the comment there)

npm run db:up                    # Postgres in Docker on host port 54320
npm run db:migrate -w api        # apply the schema
npm run db:seed -w api           # categories, projects and a first post
npm run admin:create -w api      # your admin account

npm run dev                      # shared (watch) + API + web together
```

Open http://localhost:3001.

## Writing content

**Static pages** (Home, About, Contact): edit [`apps/web/src/content/site.ts`](apps/web/src/content/site.ts) and commit. Set `CONTACT_EMAIL` in `apps/web/.env.local` to the address visitors should write to.

**Admin account:** create it once (there is no sign-up):

```bash
npm run admin:create -w api      # username, password (16+ chars), Google email, alert email
```

**Projects, posts, technologies, images, the resume and subscribers:** sign in at `/admin` (password or Google). Save drafts, preview them (also by a private link), publish now or schedule; the site updates within seconds, and subscribers get one email per post.

**Writing with AI:** [docs/writing-guide.md](docs/writing-guide.md) has the post format and a prompt to paste into any AI. Import the result in the post editor (**Import .md** or **Paste Markdown**).

Every endpoint is listed in [docs/architecture.md](docs/architecture.md#43-endpoints). Request bodies are validated against the schemas in [`packages/shared/src`](packages/shared/src); invalid input returns `400` with one message per field.

**Cross-posting to Medium/Hashnode:** set `mediumUrl` / `hashnodeUrl` to show "Also published on" links. If the original lives elsewhere, set `canonicalUrl` so search engines credit the right copy.

**Freshness:** pages are cached HTML. Publishing, editing or a scheduled post going live refreshes the affected pages at once; otherwise they refresh every few minutes in the background, with no redeploy.

## Services in production

| Service                 | Used for                            | Environment (API unless noted)                                  |
| ----------------------- | ----------------------------------- | --------------------------------------------------------------- |
| AWS S3 (private bucket) | Images and the resume               | `AWS_REGION`, `S3_BUCKET`; web: `S3_PUBLIC_ORIGIN` (build time) |
| AWS SES                 | Newsletter and sign-in alert emails | `EMAIL_PROVIDER=ses`, `EMAIL_FROM`, `EMAIL_REPLY_TO`            |
| Google OAuth            | Admin sign-in (optional)            | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                      |
| Shared secret           | Website ↔ API server calls          | `INTERNAL_SECRET` (same value in both apps)                     |

On the server, AWS credentials come from the instance's IAM role, not from keys in a file. The bucket needs CORS for the site's origin (browser uploads go straight to S3). SES needs the domain verified (DKIM records in DNS) and production access, or it only sends to verified addresses. Locally, S3 is RustFS and email goes to Mailpit (`docker-compose.yml`); see the comments in `apps/api/.env.example`.

## Google sign-in (optional)

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create a project, then **Create credentials → OAuth client ID → Web application**. Set up the consent screen first if asked: External, app name, your email; no extra scopes (only `openid` and `email` are used).
2. **Authorized redirect URIs:** `http://localhost:3001/api/auth/google/callback` (and `https://ritviksaran.dev/api/auth/google/callback` for production).
3. Put the client ID and secret in `apps/api/.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and restart the API.
4. Make sure `admin:create` was given the same Google email. The first Google sign-in links the account; after that only that Google account is accepted.

Keep 2-Step Verification on for that Google account: it is the real second factor.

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

- In progress: [Spec 001](docs/specs/001-admin-cms.md) (admin CMS, sign-in, scheduling, newsletter, media)
