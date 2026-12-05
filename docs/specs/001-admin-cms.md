# Spec 001: Admin CMS, secure login and recruiter-friendly projects

|                    |                                                           |
| ------------------ | --------------------------------------------------------- |
| **Status**         | Draft, in review                                          |
| **Owner**          | Ritvik                                                    |
| **Created**        | 2026-12-05                                                |
| **Builds on**      | [Architecture](../architecture.md)                        |
| **Open decisions** | [Section 12](#12-decisions): answer before Phase 4 starts |

## 1. Summary

Turn the portfolio from "content changed via `curl`" into a small CMS:

- Only the owner can sign in, with Google or with username + password + authenticator code.
- Projects, blog posts and categories (technologies) are edited in an admin area and appear on the site immediately.
- Projects are split into **Professional** and **Personal**, and can be filtered by technology and searched by name.
- Posts can form a **series** attached to a project.
- Home, About and a new Contact page become static: their text lives in code.

## 2. Goals and non-goals

### Goals

| ID  | Goal                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------- |
| G1  | Secure sign-in for a single admin, by Google or by password + TOTP                                        |
| G2  | Create, edit, publish, unpublish and delete projects, posts and categories from a web UI                  |
| G3  | A recruiter can find relevant work in under 3 clicks: by type (professional/personal), technology or name |
| G4  | Posts can be grouped into an ordered series tied to a project                                             |
| G5  | Home, About and Contact are static and edited in code                                                     |
| G6  | Saved changes are visible on the next page load, with no waiting for a cache timer                        |

### Non-goals (v1)

- More than one user, roles or permissions
- Public comments, likes or a newsletter
- A contact form (needs email sending and spam protection)
- Image uploads, pending [D4](#12-decisions); v1 uses image URLs
- Live updates in tabs that are already open
- Deployment and hosting (the untracked `deploy/` folder is not part of this spec)

## 3. Users and journeys

**Recruiter**

1. Opens the home page and reads the headline and summary.
2. Goes to **Projects** and selects **Professional**, then **Kafka**.
3. Opens a project, reads the key results first, then the case study.
4. Reads a related post from the project's series.
5. Opens **Contact** and taps the phone number, which opens the dialer.

**Owner (admin)**

1. Signs in at `/admin/login` (Google, or password + authenticator code).
2. Creates a post, links it to a project as "Part 3", and picks categories.
3. Previews it, publishes it, and sees it live straight away.
4. Signs out, or signs out of all devices.

## 4. Site map

### Public

| URL                | Type                     | Content                                                                           |
| ------------------ | ------------------------ | --------------------------------------------------------------------------------- |
| `/`                | Static text + live lists | Hero, skills, featured projects, latest posts                                     |
| `/projects`        | Live                     | Professional / Personal / All tabs, technology filter, name search                |
| `/projects/[slug]` | Live                     | Key results, role, company, timeline, technologies, case study, series            |
| `/blog`            | Live                     | Posts with technology filter and search                                           |
| `/blog/[slug]`     | Live                     | Post with TL;DR, series navigation (part X of Y, previous/next), cross-post links |
| `/tech/[slug]`     | Live                     | **New.** Everything that uses one technology: projects + posts                    |
| `/about`           | Static                   | Long bio, experience, skills, education                                           |
| `/contact`         | Static                   | **New.** Phone (`tel:`), email, LinkedIn, GitHub, WhatsApp ([D3](#12-decisions))  |
| `/sitemap.xml`     | Live                     | Adds `/contact` and `/tech/*`                                                     |

Filters live in the URL so links can be shared, e.g. `/projects?type=professional&tech=kafka&q=saas`. The old `/blog/tags/[tag]` redirects permanently (308) to `/tech/[slug]`.

### Admin (never indexed: `noindex` + `robots.txt` disallow)

| URL                                           | Purpose                                                                                        |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `/admin/login`                                | Google button, username/password form, then the TOTP step                                      |
| `/admin`                                      | Dashboard: projects and posts with status and last-updated time                                |
| `/admin/projects/new`, `/admin/projects/[id]` | Project editor                                                                                 |
| `/admin/posts/new`, `/admin/posts/[id]`       | Post editor                                                                                    |
| `/admin/categories`                           | Create, rename, regroup, merge, delete                                                         |
| `/admin/security`                             | Change password, set up TOTP and recovery codes, link Google, active sessions, recent sign-ins |

Admin pages address content by **id**, not slug, because the slug is editable.

## 5. Data model

### 5.1 Entities

```
Category ─┬─< ProjectCategory >─ Project ─< Post (optional link, ordered by seriesOrder)
          └─< PostCategory    >───────────── Post
User ─< Session
User ─< AuditLog
```

```prisma
enum ContentStatus { DRAFT PUBLISHED }            // replaces PostStatus
enum ProjectType   { PROFESSIONAL PERSONAL }
enum CategoryGroup { LANGUAGE FRONTEND BACKEND DATA CLOUD AI TOOLING OTHER }

model Category {
  id        Int           @id @default(autoincrement())
  slug      String        @unique            // "nestjs"
  name      String        @unique            // "NestJS"
  group     CategoryGroup @default(OTHER)
  projects  Project[]
  posts     Post[]
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt
}

model Project {
  // existing: id, slug, title, summary, content, role, repoUrl, liveUrl,
  //           coverImageUrl, featured, sortOrder, startedAt, endedAt, timestamps
  type        ProjectType   @default(PERSONAL)
  company     String?                          // required when PROFESSIONAL
  highlights  String[]                         // up to 5 key results shown first (D8)
  status      ContentStatus @default(DRAFT)
  publishedAt DateTime?
  categories  Category[]                       // replaces techStack String[]
  posts       Post[]
}

model Post {
  // existing: id, slug, title, excerpt, content, canonicalUrl, mediumUrl,
  //           hashnodeUrl, publishedAt, timestamps
  status      ContentStatus @default(DRAFT)
  categories  Category[]                       // replaces tags String[]
  projectId   Int?
  project     Project?      @relation(fields: [projectId], references: [id], onDelete: SetNull)
  seriesOrder Int?                             // "Part N"; only with projectId

  @@unique([projectId, seriesOrder])
}

model SlugRedirect {                           // D5
  id       Int    @id @default(autoincrement())
  entity   String                              // "project" | "post"
  fromSlug String
  entityId Int
  @@unique([entity, fromSlug])
}

model User {
  id               Int       @id @default(autoincrement())
  username         String    @unique
  passwordHash     String?                     // argon2id
  totpSecretEnc    String?                     // AES-256-GCM encrypted
  totpEnabled      Boolean   @default(false)
  totpLastStep     BigInt?                     // blocks replay of a used code
  recoveryCodes    String[]                    // argon2id hashes, single use
  googleSub        String?   @unique           // Google's permanent account id
  failedLogins     Int       @default(0)
  lockedUntil      DateTime?
  sessions         Session[]
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt
}

model Session {
  id         String    @id                     // SHA-256 of the cookie token
  userId     Int
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  method     String                            // "password" | "google"
  ip         String?
  userAgent  String?
  createdAt  DateTime  @default(now())
  lastSeenAt DateTime  @default(now())
  expiresAt  DateTime                          // absolute limit
}

model AuditLog {
  id        Int      @id @default(autoincrement())
  userId    Int?
  action    String                             // see 7.9
  entity    String?
  entityId  Int?
  ip        String?
  userAgent String?
  metadata  Json?
  createdAt DateTime @default(now())
  @@index([createdAt])
}
```

`Profile` and `Experience` are **removed**; their content moves to code (Section 8.1).

### 5.2 Rules

| Rule                                                                      | Enforced in                           |
| ------------------------------------------------------------------------- | ------------------------------------- |
| A `PROFESSIONAL` project must have a `company`                            | Shared schema (refinement)            |
| `seriesOrder` requires `projectId`; unique per project                    | Schema + DB constraint (409 on clash) |
| Drafts (projects **and** posts) are never returned by public endpoints    | Repository query helper               |
| Public = `PUBLISHED` and `publishedAt <= now()`                           | Same helper for both entities         |
| First publish stamps `publishedAt` (existing rule, now also for projects) | Service                               |
| Deleting a project keeps its posts and unlinks them (D6)                  | DB `onDelete: SetNull`                |
| A category in use cannot be deleted; merge it instead                     | Service → 409                         |
| Changing a published slug records a `SlugRedirect` (D5)                   | Service, in one transaction           |
| `highlights`: at most 5 entries, each up to 160 characters                | Shared schema                         |

### 5.3 Data migration

1. Create a category for every distinct value in `Project.techStack` and `Post.tags`. The slug is generated, the display name is taken from the most common spelling, and the group starts as `OTHER`; you regroup them in the admin UI afterwards.
2. Link projects and posts to those categories, then drop `techStack` and `tags`.
3. Set all existing projects and posts to `PUBLISHED`, keeping their dates.
4. Classify: the two TeamLease projects become `PROFESSIONAL` with company `TeamLease Services Limited`; `portfolio-platform` becomes `PERSONAL`.
5. Move profile and experience content into `apps/web/src/content/site.ts`, then drop those tables.

## 6. API contract

All routes are under `/api`. Bodies are JSON and are validated by schemas in `packages/shared`.

### 6.1 Public (no auth, published content only)

| Method | Route                      | Query / notes                                                                                                                      |
| ------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/projects`                | `type`, `tech` (category slugs, comma-separated, match **all**), `q` (title search, case-insensitive), `featured`, `page`, `limit` |
| GET    | `/projects/:slug`          | Adds `categories`, `highlights`, and `series` (published posts, ordered by part)                                                   |
| GET    | `/posts`                   | `tech`, `q`, `project` (slug), `page`, `limit`                                                                                     |
| GET    | `/posts/:slug`             | Adds `project` and `series: { part, total, previous, next }`                                                                       |
| GET    | `/categories`              | With counts of published projects and posts; empty categories hidden                                                               |
| GET    | `/categories/:slug`        | Category only; the tech page uses the list endpoints with `tech=`                                                                  |
| GET    | `/redirects/:entity/:slug` | New slug for an old one, or 404 (used by the web app's not-found path)                                                             |
| GET    | `/health`                  |                                                                                                                                    |

### 6.2 Authentication

| Method       | Route                                    | Purpose                                                                                                                                        |
| ------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| POST         | `/auth/login`                            | `{ username, password }`. If TOTP is enabled: sets a 5-minute `pending_2fa` cookie and returns `{ next: "totp" }`; otherwise creates a session |
| POST         | `/auth/login/totp`                       | `{ code }` (6 digits or a recovery code). Needs `pending_2fa`; creates the session                                                             |
| GET          | `/auth/google`                           | Redirects to Google with `state`, `nonce` and PKCE challenge                                                                                   |
| GET          | `/auth/google/callback`                  | Verifies the response, creates a session, redirects to `/admin`                                                                                |
| POST         | `/auth/logout`                           | Ends the current session                                                                                                                       |
| POST         | `/auth/logout-all`                       | Ends every session                                                                                                                             |
| GET          | `/auth/me`                               | `{ username, methods, totpEnabled }` or 401                                                                                                    |
| GET / DELETE | `/auth/sessions[/:id]`                   | List and revoke sessions                                                                                                                       |
| POST         | `/auth/password`                         | `{ currentPassword, newPassword }`; ends all other sessions                                                                                    |
| POST         | `/auth/totp/setup` → `/auth/totp/enable` | Returns an `otpauth://` URI (shown as a QR code), then confirms with a code and returns 10 recovery codes **once**                             |
| POST         | `/auth/google/link`                      | Starts the Google flow in "link" mode while already signed in                                                                                  |

### 6.3 Admin (valid session required, all statuses visible)

| Method                | Route                                      |
| --------------------- | ------------------------------------------ |
| GET / POST            | `/admin/projects`                          |
| GET / PATCH / DELETE  | `/admin/projects/:id`                      |
| GET / POST            | `/admin/posts`                             |
| GET / PATCH / DELETE  | `/admin/posts/:id`                         |
| POST / PATCH / DELETE | `/admin/categories[/:id]`                  |
| POST                  | `/admin/categories/:id/merge` `{ intoId }` |
| GET                   | `/admin/audit-log?page`                    |

Admin endpoints live in **separate controllers** from public ones. Public code never branches on "is admin", so a draft cannot leak through a forgotten `if`.

### 6.4 Errors

| Status | When                                                                                         |
| ------ | -------------------------------------------------------------------------------------------- |
| 400    | Validation failed (one message per field)                                                    |
| 401    | No session, session expired, or wrong credentials (always the generic "Invalid credentials") |
| 403    | Origin or content-type check failed (Section 7.5)                                            |
| 404    | Not found, including drafts requested publicly                                               |
| 409    | Duplicate slug, duplicate series part, category in use                                       |
| 423    | Account temporarily locked                                                                   |
| 429    | Rate limit exceeded (`Retry-After` header)                                                   |

## 7. Authentication and security

### 7.1 Account

- Exactly one admin, created by a CLI command (`npm run admin:create -w api`) that prompts for a username and password. **There is no sign-up endpoint.**
- Password policy: at least 12 characters, at most 128, and not containing the username.

### 7.2 Password sign-in

```
username + password ──▶ argon2id verify ──▶ TOTP enabled? ──yes──▶ pending_2fa cookie (5 min)
                                                 │                          │
                                                 no                  6-digit code or recovery code
                                                 ▼                          ▼
                                             session ◀──────────────── TOTP verify
```

- Password hashing: **argon2id** (memory-hard).
- Errors never reveal whether the username exists. An unknown user still costs one hash computation, so response timing doesn't reveal it either.
- **Lockout:** 5 failed attempts within 15 minutes lock the account for 15 minutes (423). This counts wrong TOTP codes too.
- **TOTP:** RFC 6238, 30-second steps, ±1 step tolerance. A used step is stored so the same code can't be replayed. The secret is encrypted at rest with `TOTP_ENCRYPTION_KEY`.
- **Recovery codes:** 10 single-use codes, stored hashed, shown once.

### 7.3 Google sign-in

- OpenID Connect authorization-code flow with **PKCE**, `state` (CSRF) and `nonce` (replay protection). The ID token's signature, issuer, audience and expiry are verified.
- Accepted only if the token's `sub` equals the stored `User.googleSub`. Google is linked from `/admin/security` while signed in with a password, or on first run from `ADMIN_GOOGLE_EMAIL` when the token has `email_verified = true`.
- Google sign-in skips the app's TOTP step and relies on Google's 2-Step Verification. **Recommendation:** turn that on for your Google account.

### 7.4 Sessions

| Property         | Value                                                                         |
| ---------------- | ----------------------------------------------------------------------------- |
| Token            | 32 random bytes (256 bits); only its SHA-256 hash is stored                   |
| Cookie           | `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain` |
| Idle timeout     | 2 hours (sliding, refreshed at most once a minute)                            |
| Absolute timeout | 7 days                                                                        |
| Rotation         | New token at every sign-in; the old pending cookie is cleared                 |
| Revocation       | Sign out, sign out everywhere, password change ends other sessions            |

Tokens are never placed in `localStorage` or readable by JavaScript.

### 7.5 Request forgery (CSRF)

- `SameSite=Lax` cookies.
- Every non-GET request to the API must be `Content-Type: application/json`, which forces a browser preflight for cross-site requests. If an `Origin` header is present, it must match `SITE_ORIGIN`.
- Admin writes go through Next.js **Server Actions**, which check the origin themselves (Section 8.8).

### 7.6 One origin

Next.js rewrites `/api/auth/*` to the NestJS API. The browser only ever talks to the site's own origin, so the session cookie is first-party and needs no CORS. Admin pages read data on the Next.js server, which forwards the session cookie to the API.

### 7.7 Rate limits (per IP, with `@nestjs/throttler`)

| Scope                             | Limit                            |
| --------------------------------- | -------------------------------- |
| `/auth/login`, `/auth/login/totp` | 5 per minute (+ account lockout) |
| Other `/auth/*`                   | 20 per minute                    |
| `/admin/*`                        | 120 per minute                   |
| Public reads                      | 300 per minute                   |

### 7.8 Headers and content safety

- **API:** standard security headers (helmet).
- **Web:** Content-Security-Policy; `X-Frame-Options: DENY`; `Referrer-Policy: strict-origin-when-cross-origin`; HSTS in production.
- **Markdown** is rendered with raw HTML disabled (as today), so written content cannot inject scripts.
- Admin pages are never cached and always send `Cache-Control: no-store`.

### 7.9 Audit log

Recorded with time, IP and user agent: `LOGIN_SUCCESS`, `LOGIN_FAILURE`, `ACCOUNT_LOCKED`, `LOGOUT`, `LOGOUT_ALL`, `PASSWORD_CHANGED`, `TOTP_ENABLED`, `GOOGLE_LINKED`, `SESSION_REVOKED`, and `CREATE` / `UPDATE` / `DELETE` / `PUBLISH` / `UNPUBLISH` with the entity and id. It is viewable at `/admin/security`.

### 7.10 Configuration

New environment variables, all validated at startup: `SITE_ORIGIN`, `TOTP_ENCRYPTION_KEY` (32 bytes, base64), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `ADMIN_GOOGLE_EMAIL` (optional).

- `ADMIN_API_KEY` is **removed**.
- If the Google variables are missing, the Google button is hidden and only password sign-in is available.

### 7.11 Threat summary

| Threat                     | Defence                                                                             |
| -------------------------- | ----------------------------------------------------------------------------------- |
| Password guessing          | argon2id, rate limit, lockout, mandatory TOTP (D1)                                  |
| Leaked password            | TOTP second factor; Google path relies on Google 2FA                                |
| Stolen session cookie      | `HttpOnly`/`Secure`/`__Host-` cookie, short idle timeout, revocation, sessions list |
| Cross-site request forgery | `SameSite`, JSON-only + origin check, Server Action origin check                    |
| User enumeration           | Generic errors, constant-cost failure path                                          |
| OAuth login CSRF / replay  | `state`, `nonce`, PKCE, `sub` match                                                 |
| Stored XSS via content     | Raw HTML disabled in Markdown, CSP                                                  |
| Database leak              | Only hashes of passwords, recovery codes and session tokens; TOTP secret encrypted  |
| Draft leakage              | Separate public/admin controllers; shared "published" query helper; tests           |

## 8. Website changes

### 8.1 Static content

`apps/web/src/content/site.ts` is a typed object holding:

- name, headline, short and long bio
- experience and education
- skills
- contact details: phone, email, LinkedIn, GitHub, WhatsApp
- resume URL

Home, About, Contact, the header and the footer import it. To change any of them, edit the file and commit.

### 8.2 Contact page

- **Phone:** `<a href="tel:+919526067536">`. On phones it opens the dialer with the number filled in. Browsers cannot open call logs.
- **Email:** `mailto:`.
- **WhatsApp:** `https://wa.me/919526067536` (D3).
- **LinkedIn and GitHub.**
- Each item has a "copy" button for desktop visitors.

### 8.3 Projects list

- Tabs: **All / Professional / Personal**, with counts.
- Technology chips, grouped by category group. Selecting several narrows the results (AND).
- Search box: filters by title as you type (debounced 300 ms) and updates the URL without a full reload.
- Results count, a "clear filters" control, and an empty state.
- The filtered list renders inside `<Suspense>` (it depends on `searchParams`); the data comes from cached functions keyed by the filter values.

### 8.4 Project page (recruiter-first order)

1. Title, a Professional/Personal badge, company, role, timeline
2. **Key results** (`highlights`)
3. Technologies, as chips linking to `/tech/[slug]`
4. Live and source links
5. Case study (Markdown)
6. **Series:** "Writing about this project", listing the posts in part order

### 8.5 Blog

- The list gets a technology filter and search, like projects.
- A post in a series shows a box: "Part 2 of 4 · _AI-driven Legacy Modernization_", with previous/next links and a link to the project.

### 8.6 Technology pages `/tech/[slug]`

The technology name and group, then "Projects using it" and "Posts about it". These are prerendered for all categories in use and included in the sitemap.

### 8.7 Header and footer

- Navigation: Projects · Blog · About · Contact.
- A **Resume** button, shown when `resumeUrl` is set (D9).

### 8.8 Admin UI

- Layout with a sidebar (Dashboard, Projects, Posts, Categories, Security) and the signed-in user with a sign-out button.
- **Dashboard tables** show title, type/status badge and last update, and can be filtered by status.
- **Editor:**
  - form fields on the left; Markdown editor with live preview (same `Markdown` component as the public site)
  - slug auto-generated from the title until edited by hand; changing a published slug asks for confirmation and explains the redirect (D5)
  - category multi-select that can create a category on the fly
  - post editor: project select + part number
  - actions: **Save draft**, **Publish**, **Unpublish**, **Delete** (with confirmation), **View on site**
  - a warning before leaving with unsaved changes
- **Saving** goes through Next.js **Server Actions**:
  1. Validate with the shared schema (instant field errors).
  2. Call the admin API, forwarding the session cookie.
  3. Call `updateTag('projects' | 'posts' | 'categories' | 'project:<slug>' | 'post:<slug>')`, so the public pages are fresh on the next load (G6).
- **Route protection:** every `/admin/*` page (except login) checks `/api/auth/me` on the server and redirects to `/admin/login` if signed out. The API enforces the session independently, so the page check is for UX only.

## 9. Non-functional requirements

| Area            | Requirement                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Performance     | Public pages are served from cache; filtered views render on the server with cached data; admin is uncached. "Medium" target: public pages respond quickly on repeat views, and no page waits on more than one API round trip. |
| Accessibility   | Every control is keyboard-usable with visible focus; form fields have labels; colour contrast meets WCAG AA; tab and chip state is announced (`aria-pressed` / `aria-selected`)                                                |
| SEO             | Canonical URLs; sitemap includes `/contact` and `/tech/*`; `/admin` has `noindex` and is disallowed in `robots.txt`; 308 for old tag URLs and changed slugs                                                                    |
| Maintainability | Existing layering and conventions (CLAUDE.md); new modules: `categories`, `auth`, `users`, `audit`, `admin-projects`, `admin-posts`, `admin-categories`                                                                        |
| Testing         | Unit tests for rules (publish, series, slug redirect, lockout, TOTP window, session expiry); e2e tests for every acceptance criterion marked 🔒                                                                                |

## 10. Acceptance criteria

**Content and data**

- [ ] AC1. Existing projects and posts survive the migration with their dates, and their old technologies and tags become categories.
- [ ] AC2. 🔒 A draft project or post is never returned by any public endpoint or page, by slug, list, series, tech page or sitemap.
- [ ] AC3. Two posts cannot share the same part number in one project (409).
- [ ] AC4. Deleting a project keeps its posts, now without a series.
- [ ] AC5. A category in use cannot be deleted; merging moves all its links to the target.
- [ ] AC6. After a published slug changes, the old URL redirects (308) to the new one.

**Public site**

- [ ] AC7. `/projects?type=professional&tech=kafka` shows only published professional projects tagged Kafka, and the URL reproduces the view when shared.
- [ ] AC8. Searching "saas" on Projects narrows the list without a full page reload.
- [ ] AC9. A project page lists its series posts in part order; a post page shows "Part N of M" with working previous/next links.
- [ ] AC10. `/tech/nestjs` lists every published project and post using NestJS.
- [ ] AC11. On a phone, tapping the phone number on `/contact` opens the dialer with the number filled in.
- [ ] AC12. Home, About and Contact contain no API calls for their text (only the project/post lists on Home are live).

**Admin and security**

- [ ] AC13. 🔒 Every `/api/admin/*` route returns 401 without a valid session.
- [ ] AC14. 🔒 The wrong password and an unknown username return the same 401 message.
- [ ] AC15. 🔒 The 6th failed attempt within 15 minutes returns 423, and a correct password is refused until the lock expires.
- [ ] AC16. 🔒 With TOTP enabled, the right password alone does not create a session; a reused code is rejected.
- [ ] AC17. 🔒 Google sign-in with an account other than the linked one is refused.
- [ ] AC18. 🔒 The session cookie is `HttpOnly`, `Secure`, `SameSite=Lax`; it stops working after sign-out, after 2 hours idle, or after 7 days.
- [ ] AC19. 🔒 A cross-origin POST with the session cookie is rejected (403).
- [ ] AC20. Publishing in the admin makes the change visible on the next public page load.
- [ ] AC21. Every sign-in attempt and content change appears in the audit log.
- [ ] AC22. `ADMIN_API_KEY` and the profile endpoints no longer exist.

## 11. Rollout plan

Each phase ends with lint, tests, e2e and a build passing, plus Conventional Commits. `docs/architecture.md` is updated in the same phase.

| Phase                     | Scope                                                                                                                                                       | Done when                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| **1. Data model**         | Category, project type/company/highlights/status, post ↔ project series, `ContentStatus`, SlugRedirect; migration (5.3); shared schemas; public API filters | AC1–AC6 pass via API tests                    |
| **2. Static pages**       | `content/site.ts`; Home/About read it; new `/contact`; profile module and tables removed                                                                    | AC11, AC12; About and Home unchanged visually |
| **3. Public site**        | Projects tabs, filters and search; project page order; series UI; `/tech/[slug]`; blog filters; tag-URL redirects; sitemap                                  | AC7–AC10                                      |
| **4. Auth backend**       | User, Session, AuditLog; password + argon2id; TOTP + recovery codes; Google OIDC; guards; rate limits; headers; `admin:create` CLI; remove the API key      | AC13–AC19, AC21, AC22                         |
| **5. Admin UI**           | Login, dashboard, editors with preview, categories, security page; Server Actions + `updateTag`                                                             | AC20; full journey in Section 3 works by hand |
| **6. Hardening and docs** | CSP, `robots.txt`, accessibility pass, README and architecture update                                                                                       | All ACs ticked                                |

Phases 1–3 need no decisions from Section 12 except D5–D8. Phase 4 needs D1 and D2.

## 12. Decisions

| ID  | Question                                                                                 | Recommendation                                                                                | Answer    |
| --- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------- |
| D1  | Require an authenticator code (TOTP) for password sign-in?                               | **Yes.** A leaked password alone should never be enough.                                      | _pending_ |
| D2  | Google sign-in needs an OAuth client from Google Cloud Console (only you can create it). | Build it; until the keys exist, the Google button stays hidden. Setup steps go in the README. | _pending_ |
| D3  | Show phone +91 95260 67536 publicly? Add WhatsApp?                                       | Yes to both, as requested; scraping is a known trade-off.                                     | _pending_ |
| D4  | Image uploads in v1?                                                                     | **No.** Use image URLs in v1; add uploads (e.g. S3) in a later spec.                          | _pending_ |
| D5  | Keep old URLs working when a slug changes?                                               | **Yes**, via `SlugRedirect` (small and cheap).                                                | _pending_ |
| D6  | Deleting a project with series posts?                                                    | **Unlink** the posts and keep them.                                                           | _pending_ |
| D7  | Replace post tags with categories?                                                       | **Yes**, one vocabulary for the whole site.                                                   | _pending_ |
| D8  | Add `highlights` (key results) to projects?                                              | **Yes**: recruiters read these first.                                                         | _pending_ |
| D9  | Resume PDF for the header button?                                                        | Export `resume.tex` to PDF and put it in `apps/web/public/`.                                  | _pending_ |

## 13. Out of scope / later

Image uploads, a contact form, an RSS feed, OG images, view counts, passkeys (WebAuthn), multiple users, deployment.
