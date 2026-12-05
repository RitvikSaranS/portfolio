# Project conventions

Monorepo (npm workspaces): `apps/web` (Next.js 16), `apps/api` (NestJS 12, ESM), `packages/shared` (Zod contracts).

## Docs

- `docs/architecture.md` describes the system as it is. Update it in the same change as the code.
- `docs/specs/NNN-*.md` describe planned changes. Build from an approved spec; if the plan changes mid-build, update the spec first.

## Rules

- Contracts live in `packages/shared`. Add or change a schema there first; the API validates with it (`@Body({ schema })`) and the web app uses its types. Rebuild with `npm run build -w @portfolio/shared`.
- API features follow controller → service → repository → mapper. Only repositories import Prisma; controllers stay thin; responses are always mapped DTOs, never raw rows.
- Write routes use `@AdminOnly()`. Public post reads must only return published posts.
- API code is ESM: relative imports end in `.js`. Tests use Vitest (`vi.fn()`).
- The web app reads content only through `src/lib/content.ts` (`'use cache'` + `cacheLife`). Pages are Server Components; dynamic routes await `params` inside `<Suspense>`.
- Next.js 16 differs from older versions: check `node_modules/next/dist/docs/` before using an unfamiliar API.
- Prisma 7: config in `apps/api/prisma7.config.ts`, client generated to `apps/api/src/generated/prisma` (git-ignored). After schema changes: `npm run db:migrate -w api`.
- Local ports: web 3001, API 4000, Postgres 54320.
- Commits follow Conventional Commits with scopes `web`, `api`, `shared`.

## Verify before committing

`npm run lint`, `npm test`, `npm run test:e2e -w api` (DB up), `npm run build` (API up).
