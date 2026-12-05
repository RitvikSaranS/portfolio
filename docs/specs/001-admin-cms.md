# Spec 001: Admin CMS, scheduling, newsletter and secure login

|                    |                                                                 |
| ------------------ | --------------------------------------------------------------- |
| **Status**         | Draft v2, in review                                             |
| **Owner**          | Ritvik                                                          |
| **Created**        | 2026-12-05                                                      |
| **Builds on**      | [Architecture](../architecture.md)                              |
| **Open decisions** | [Section 14](#14-decisions): each phase lists the ones it needs |

**Changelog**

- v3 (2026-12-05): added the on-demand **AI summary** for projects and posts (10.11, AC35–AC38); email provider decided: **Amazon SES** (7.6); sender address recommendation (D12); new decision D14.
- v2 (2026-12-05): clarified how projects and posts relate (10.4); added scheduling for projects and posts (Section 6), the newsletter with double opt-in and email announcements (Section 7), and acceptance criteria AC23–AC34. Confirmed: projects and posts are dynamic and editable; sign-in by username/password or Google.
- v1 (2026-12-05): first draft.

## 1. Summary

Turn the portfolio from "content changed via `curl`" into a small CMS for one author:

- **Sign-in:** only the owner, with Google or with username and password.
- **Dynamic content:** projects, blog posts and categories (technologies) are written in an admin area.
- **Publishing:** each item is a **draft**, **scheduled** for a date and time, or **live**.
- **Newsletter:** readers can subscribe, verify their email, and get a friendly email when a **new** post or project goes live (never for edits).
- **Projects:** split into **Professional** and **Personal**, filterable by technology and searchable by name.
- **Series:** posts can form an ordered series attached to a project.
- **Fixed pages:** Home, About and a new Contact page are static; their text lives in code.

## 2. Goals and non-goals

### Goals

| ID  | Goal                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------- |
| G1  | Secure sign-in for a single admin, by Google or by username + password                                    |
| G2  | Create, edit, unpublish and delete projects, posts and categories from a web UI                           |
| G3  | A recruiter can find relevant work in under 3 clicks: by type (professional/personal), technology or name |
| G4  | Posts can be grouped into an ordered series tied to a project                                             |
| G5  | Home, About and Contact are static and edited in code                                                     |
| G6  | Saved changes are visible on the next page load, with no waiting for a cache timer                        |
| G7  | Projects and posts can be saved as drafts or scheduled to go live automatically at a chosen time          |
| G8  | Readers can subscribe with a verified email and receive one announcement per new post or project          |

### Non-goals (v1)

- More than one user, roles or permissions
- Public comments or likes
- Emails for **updates** to existing content, manual campaigns, or digests
- Open/click tracking in emails (privacy-invasive; not needed for a personal list)
- A contact form
- Image uploads, pending [D4](#14-decisions); v1 uses image URLs
- Live updates in tabs that are already open
- Deployment and hosting (the untracked `deploy/` folder is not part of this spec)

## 3. Users and journeys

**Recruiter**

1. Opens the home page and reads the headline and summary.
2. Goes to **Projects** and selects **Professional**, then **Kafka**.
3. Opens a project, reads the key results first, then the case study.
4. Reads a related post from the project's series.
5. Opens **Contact** and taps the phone number, which opens the dialer.

**Reader**

1. Finishes a post and sees "Get the next one in your inbox".
2. Enters an email and sees "Check your inbox to confirm".
3. Clicks the link in the confirmation email, then **Confirm** on the page it opens, and is subscribed (gets a short welcome email).
4. Later receives "New post: …" with the TL;DR and a **Read the post** button.
5. Can unsubscribe with one click from any email.

**Owner (admin)**

1. Signs in at `/admin/login` (Google, or username + password).
2. Writes a post, links it to a project as "Part 3", picks categories, and saves it as a draft.
3. Previews it and **schedules** it for Monday 09:00 IST.
4. At 09:00 the post goes live on its own, the site refreshes, and subscribers get the announcement.
5. Signs out, or signs out of all devices.

## 4. Site map

### Public

| URL                       | Type                     | Content                                                                                     |
| ------------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| `/`                       | Static text + live lists | Hero, skills, featured projects, latest posts, newsletter signup                            |
| `/projects`               | Live                     | Professional / Personal / All tabs, technology filter, name search                          |
| `/projects/[slug]`        | Live                     | Key results, role, company, timeline, technologies, case study, series                      |
| `/blog`                   | Live                     | Posts with technology filter and search                                                     |
| `/blog/[slug]`            | Live                     | Post with TL;DR, series navigation, cross-post links, newsletter signup at the end          |
| `/tech/[slug]`            | Live                     | **New.** Everything that uses one technology: projects + posts                              |
| `/about`                  | Static                   | Long bio, experience, skills, education                                                     |
| `/contact`                | Static                   | **New.** Phone (`tel:`), email, LinkedIn, GitHub, WhatsApp ([D3](#14-decisions))            |
| `/newsletter/confirm`     | Live                     | **New.** "Confirm your subscription" button (token in URL)                                  |
| `/newsletter/unsubscribe` | Live                     | **New.** "Unsubscribe" button (token in URL), with a way to resubscribe if it was a mistake |
| `/sitemap.xml`            | Live                     | Adds `/contact` and `/tech/*`                                                               |

- The footer on every page has a compact newsletter signup.
- Filters live in the URL so links can be shared, e.g. `/projects?type=professional&tech=kafka&q=saas`.
- The old `/blog/tags/[tag]` redirects permanently (308) to `/tech/[slug]`.

### Admin (never indexed: `noindex` + `robots.txt` disallow)

| URL                                           | Purpose                                                                                 |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `/admin/login`                                | Google button, or a username/password form (+ TOTP step if [D1](#14-decisions) is yes)  |
| `/admin`                                      | Dashboard: drafts, scheduled items (with go-live time) and live items; subscriber count |
| `/admin/projects/new`, `/admin/projects/[id]` | Project editor                                                                          |
| `/admin/posts/new`, `/admin/posts/[id]`       | Post editor                                                                             |
| `/admin/categories`                           | Create, rename, regroup, merge, delete                                                  |
| `/admin/subscribers`                          | Counts by status, list, search, delete, CSV export, recent email deliveries             |
| `/admin/security`                             | Change password, TOTP and recovery codes, link Google, active sessions, recent sign-ins |

Admin pages address content by **id**, not slug, because the slug is editable.

## 5. Data model

### 5.1 Entities

```
Category ─┬─< ProjectCategory >─ Project ─< Post (optional link, ordered by seriesOrder)
          └─< PostCategory    >───────────── Post
User ─< Session            User ─< AuditLog
Subscriber ─< EmailOutbox (one row per email to send)
```

```prisma
enum ContentStatus    { DRAFT PUBLISHED }        // replaces PostStatus; "scheduled" is derived (Section 6)
enum ProjectType      { PROFESSIONAL PERSONAL }
enum CategoryGroup    { LANGUAGE FRONTEND BACKEND DATA CLOUD AI TOOLING OTHER }
enum SubscriberStatus { PENDING ACTIVE UNSUBSCRIBED }
enum EmailStatus      { QUEUED SENT FAILED }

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
  type              ProjectType   @default(PERSONAL)
  company           String?                    // required when PROFESSIONAL
  highlights        String[]                   // up to 5 key results shown first (D8)
  aiSummary         String?                    // saved "AI summary", loaded on click (10.11)
  status            ContentStatus @default(DRAFT)
  publishedAt       DateTime?                  // go-live time; in the future = scheduled
  notifySubscribers Boolean       @default(true)
  launchedAt        DateTime?                  // when go-live side effects ran (Section 6.3)
  categories        Category[]                 // replaces techStack String[]
  posts             Post[]

  @@index([status, publishedAt])
}

model Post {
  // existing: id, slug, title, excerpt, content, canonicalUrl, mediumUrl,
  //           hashnodeUrl, publishedAt, timestamps
  status            ContentStatus @default(DRAFT)
  notifySubscribers Boolean       @default(true)
  launchedAt        DateTime?
  categories        Category[]                 // replaces tags String[]
  aiSummary         String?                    // saved "AI summary", loaded on click (10.11)
  projectId         Int?
  project           Project?      @relation(fields: [projectId], references: [id], onDelete: SetNull)
  seriesOrder       Int?                       // "Part N"; only with projectId

  @@unique([projectId, seriesOrder])
}

model SlugRedirect {                           // D5
  id       Int    @id @default(autoincrement())
  entity   String                              // "project" | "post"
  fromSlug String
  entityId Int
  @@unique([entity, fromSlug])
}

model Subscriber {
  id                   Int              @id @default(autoincrement())
  email                String           @unique    // trimmed, lowercased
  status               SubscriberStatus @default(PENDING)
  confirmTokenHash     String?          @unique    // SHA-256 of the emailed token
  confirmExpiresAt     DateTime?
  consentAt            DateTime                    // when they submitted the form
  consentIp            String?
  confirmedAt          DateTime?
  unsubscribedAt       DateTime?
  createdAt            DateTime         @default(now())
  updatedAt            DateTime         @updatedAt
  emails               EmailOutbox[]
}

model EmailOutbox {
  id            Int         @id @default(autoincrement())
  dedupeKey     String      @unique              // e.g. "announce:post:12:sub:5"; never send twice
  subscriberId  Int?
  subscriber    Subscriber? @relation(fields: [subscriberId], references: [id], onDelete: Cascade)
  to            String
  template      String                           // "confirm" | "welcome" | "new-post" | "new-project" | "test"
  payload       Json                             // data the template renders
  status        EmailStatus @default(QUEUED)
  attempts      Int         @default(0)
  nextAttemptAt DateTime    @default(now())
  lastError     String?
  providerId    String?                          // message id returned by the provider
  sentAt        DateTime?
  createdAt     DateTime    @default(now())

  @@index([status, nextAttemptAt])
}

model User {
  id            Int       @id @default(autoincrement())
  username      String    @unique
  passwordHash  String?                          // argon2id
  totpSecretEnc String?                          // AES-256-GCM encrypted (D1)
  totpEnabled   Boolean   @default(false)
  totpLastStep  BigInt?                          // blocks replay of a used code
  recoveryCodes String[]                         // argon2id hashes, single use
  googleSub     String?   @unique                // Google's permanent account id
  failedLogins  Int       @default(0)
  lockedUntil   DateTime?
  sessions      Session[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model Session {
  id         String   @id                        // SHA-256 of the cookie token
  userId     Int
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  method     String                              // "password" | "google"
  ip         String?
  userAgent  String?
  createdAt  DateTime @default(now())
  lastSeenAt DateTime @default(now())
  expiresAt  DateTime                            // absolute limit
}

model AuditLog {
  id        Int      @id @default(autoincrement())
  userId    Int?
  action    String                               // see 9.9
  entity    String?
  entityId  Int?
  ip        String?
  userAgent String?
  metadata  Json?
  createdAt DateTime @default(now())
  @@index([createdAt])
}
```

`Profile` and `Experience` are **removed**; their content moves to code (Section 10.1).

### 5.2 Rules

| Rule                                                                                      | Enforced in                           |
| ----------------------------------------------------------------------------------------- | ------------------------------------- |
| A `PROFESSIONAL` project must have a `company`                                            | Shared schema (refinement)            |
| `seriesOrder` requires `projectId`; unique per project                                    | Schema + DB constraint (409 on clash) |
| Only **live** items (Section 6.1) are returned by public endpoints                        | One shared repository query helper    |
| Deleting a project keeps its posts and unlinks them (D6)                                  | DB `onDelete: SetNull`                |
| A category in use cannot be deleted; merge it instead                                     | Service → 409                         |
| Changing a live item's slug records a `SlugRedirect` (D5)                                 | Service, in one transaction           |
| `highlights`: at most 5 entries, each up to 160 characters                                | Shared schema                         |
| `aiSummary`: up to 1,200 characters; plain text with simple Markdown (bold, bullet lists) | Shared schema                         |
| An email is sent at most once per `dedupeKey`                                             | DB unique constraint                  |

### 5.3 Data migration

1. Create a category for every distinct value in `Project.techStack` and `Post.tags`. The slug is generated, the display name is taken from the most common spelling, and the group starts as `OTHER`; you regroup them in the admin UI afterwards.
2. Link projects and posts to those categories, then drop `techStack` and `tags`.
3. Set all existing projects and posts to `PUBLISHED`, keeping their dates.
4. Set `launchedAt = now()` on every existing item, so **nothing already published is ever announced** (AC34).
5. Classify: the two TeamLease projects become `PROFESSIONAL` with company `TeamLease Services Limited`; `portfolio-platform` becomes `PERSONAL`.
6. Move profile and experience content into `apps/web/src/content/site.ts`, then drop those tables.

## 6. Publishing and scheduling

### 6.1 States

The database stores only `status` and `publishedAt`. What the owner sees is derived from them, so there is no separate state to keep in sync:

| Shown in admin | `status`    | `publishedAt`      | Visible publicly?   |
| -------------- | ----------- | ------------------ | ------------------- |
| **Draft**      | `DRAFT`     | any / null         | No                  |
| **Scheduled**  | `PUBLISHED` | in the future      | No, until that time |
| **Live**       | `PUBLISHED` | now or in the past | Yes                 |

This applies identically to **projects and posts**.

### 6.2 Actions in the editor

| Action              | Effect                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Save draft**      | `status = DRAFT`. Never public, never emailed.                                                                           |
| **Publish now**     | `status = PUBLISHED`, `publishedAt = now`                                                                                |
| **Schedule…**       | Pick a date and time (shown in `OWNER_TIMEZONE`, default Asia/Kolkata; stored in UTC). Must be at least 2 minutes ahead. |
| **Reschedule**      | Change the time of a scheduled item                                                                                      |
| **Cancel schedule** | Back to **Draft**                                                                                                        |
| **Unpublish**       | A live item goes back to **Draft**. Its URL returns 404 and it leaves lists and sitemap.                                 |

Editing a live item **does not** change `publishedAt` and does not email anyone.

### 6.3 Going live: the launch processor

A scheduled item has to become visible, and its emails go out, **without anyone being online**. A small job in the API handles both:

```
every minute (and immediately after "Publish now"):
  for each project/post where status = PUBLISHED and publishedAt <= now and launchedAt is null:
    1. claim it:   UPDATE … SET launchedAt = now() WHERE id = ? AND launchedAt IS NULL
                   (if 0 rows changed, another run already claimed it: skip)
    2. refresh the website cache:  POST {WEB_INTERNAL_URL}/internal/revalidate  (shared secret)
    3. if notifySubscribers: queue one "new-post"/"new-project" email per ACTIVE subscriber
       (EmailOutbox rows with dedupeKey "announce:<entity>:<id>:sub:<subscriberId>")
```

Properties:

- **Idempotent:** the conditional update and the `dedupeKey` mean a crash or double run never announces twice.
- **"New, not updates":** `launchedAt` is set once and never cleared. Unpublishing and republishing, or editing, never re-announce.
- **Timing:** a scheduled item goes live within about one minute of its time. The website's own `cacheLife('minutes')` remains a safety net if the revalidation call fails.
- Uses `@nestjs/schedule` in the API process. This is fine for a single instance; the conditional claim keeps it safe if a second instance is ever added.

### 6.4 Website cache refresh

| Trigger                  | Mechanism                                                                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Owner saves in the admin | Next.js Server Action calls `updateTag(...)` (immediate, read-your-own-writes)                                                                                                        |
| Scheduled item goes live | API calls the web's `POST /internal/revalidate` route handler (secret header), which calls `revalidateTag(tag, { expire: 0 })`. The exact Next 16 API is confirmed at implementation. |

## 7. Newsletter and email

### 7.1 Subscribing (double opt-in)

```
form (email + hidden honeypot) ─▶ POST /newsletter/subscribe ─▶ always "Check your inbox"
                                        │
                     new or PENDING ────┤──── ACTIVE: do nothing (don't reveal it)
                                        ▼
                    confirmation email with link /newsletter/confirm?token=…  (valid 48 h, single use)
                                        ▼
                    page shows a "Confirm subscription" button ─▶ POST /newsletter/confirm
                                        ▼
                                 ACTIVE + welcome email
```

- **Double opt-in:** nobody receives newsletters until they click the link, so others can't sign you up and lists stay clean.
- **Confirm by button, not by visiting the link:** email security scanners open links automatically, and a GET that confirmed would let a scanner confirm on someone's behalf.
- **Same response for every email**, so the form can't be used to discover who is subscribed.
- **Abuse limits:**
  - 5 subscribe requests per hour per IP
  - at most 1 confirmation email per address per 10 minutes
  - a hidden honeypot field (bots fill it and get a fake success)
- Unconfirmed `PENDING` subscribers are deleted after 7 days.
- Someone who unsubscribed can subscribe again; they go through confirmation again.

### 7.2 Unsubscribing

- Every newsletter email has an **Unsubscribe** link to `/newsletter/unsubscribe?token=…`, where a button confirms.
- Every newsletter email also carries `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers (RFC 8058). Gmail and Yahoo require these for bulk senders and show their own "Unsubscribe" button. This endpoint accepts the form-encoded one-click POST and is exempt from the JSON-only rule in 9.5, because the token is its authorization.
- **Unsubscribe tokens** are an HMAC of the subscriber id using `NEWSLETTER_TOKEN_SECRET`. They are stateless and can't be guessed or altered.
- **Unsubscribed** addresses are kept as `UNSUBSCRIBED` so they are never emailed again. The owner can delete a subscriber completely from the admin.

### 7.3 What we store

The email address, status, when and from which IP they consented, and confirmation/unsubscribe times. Nothing else: no names, no tracking. A one-line privacy note sits under every signup form.

### 7.4 Emails

| Template      | Sent when                      | Content                                                                                                             |
| ------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `confirm`     | Someone subscribes             | "One click to confirm", the button, "ignore this if it wasn't you", link expiry                                     |
| `welcome`     | Confirmation succeeds          | What to expect (new posts and projects, no spam), plus the 3 latest posts                                           |
| `new-post`    | A post goes live               | Title, TL;DR (excerpt), reading time, technologies, "Part N of M" if in a series, **Read the post** button          |
| `new-project` | A project goes live            | Title, Professional/Personal + company, summary, key results (highlights), technologies, **See the project** button |
| `test`        | Owner clicks "Send test email" | The `new-post`/`new-project` email for a draft, sent only to the owner, subject prefixed `[TEST]`                   |

Design rules:

- **Teaser, not the full article** ([D11](#14-decisions)). Emails stay short and render reliably in every client, and readers come to the site, where code blocks and diagrams look right.
- **Friendly and on-brand:**
  - the site's accent colour and typography
  - a single column, readable on phones
  - dark-mode friendly
  - first-person sign-off from you
- **Always an HTML and a plain-text version.**
- **Footer on every email:** why they're getting it, an unsubscribe link, and a link to the site.
- **Built as React components** with React Email (TSX → HTML + text). They can be previewed in the browser during development and use the same data types as the site.

### 7.5 Sending

```
EmailOutbox (QUEUED) ─▶ sender job (every 10 s, batch of 20, provider rate limit)
                             ├─ success ─▶ SENT (providerId, sentAt)
                             └─ failure ─▶ attempts+1, retry after 1 m, 5 m, 30 m, 2 h, 12 h; then FAILED
```

- The **outbox pattern** means publishing never waits on the email provider, and nothing is lost if the API restarts.
- **Provider behind an interface:** an `EmailSender` interface with one implementation per provider (the Strategy pattern), selected by `EMAIL_PROVIDER`:
  - `smtp` for development: [Mailpit](https://mailpit.axllent.org) in docker-compose catches every email, viewable at `http://localhost:8025`. **No real email is ever sent from a dev machine.**
  - `ses` in production: **Amazon SES**, decided in [D10](#14-decisions). Setup in 7.6.
- **Deliverability:** production sending needs a domain with SPF, DKIM and DMARC records. That's part of deployment; until then, the newsletter runs fully against Mailpit.
- **Later:** handling bounce and complaint notifications from the provider, to stop emailing dead addresses automatically.

### 7.6 Amazon SES setup

Production email goes through **Amazon SES** (D10), using the AWS SDK v3 (`@aws-sdk/client-sesv2`, `SendEmail`).

| Step                         | What and why                                                                                                                                                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Own a domain              | SES can't send as `@gmail.com`: Gmail's DMARC policy would send those emails to spam or reject them. The newsletter needs your own domain (D12).                                                                              |
| 2. Verify the domain in SES  | Region **ap-south-1 (Mumbai)**, close to you. Turn on **Easy DKIM**: SES gives 3 CNAME records to add to DNS, so every email is cryptographically signed by your domain.                                                      |
| 3. Custom MAIL FROM          | Use a subdomain such as `mail.<domain>` (an MX + SPF TXT record) so SPF passes **and aligns** with your domain.                                                                                                               |
| 4. DMARC                     | Add a TXT record at `_dmarc.<domain>`: start with `p=none` plus a report address, then move to `p=quarantine` once reports look clean. Gmail and Yahoo require DMARC for bulk senders.                                        |
| 5. Leave the sandbox         | New SES accounts can only email verified addresses, at most 200 per day. Request production access in the SES console, describing the double opt-in newsletter and one-click unsubscribe; approval usually takes about a day. |
| 6. Credentials               | On AWS hosting, use an **IAM role** that allows only `ses:SendEmail` for that identity, with no access keys in env files. Locally, SES isn't used at all (Mailpit).                                                           |
| 7. Configuration set (later) | Route bounce and complaint events to SNS for automatic suppression (the "later" item in Section 15). Until then, SES's own account-level suppression list blocks known-bad addresses.                                         |

**Sender addresses** (D12)

| Header      | Value                                      | Why                                                                       |
| ----------- | ------------------------------------------ | ------------------------------------------------------------------------- |
| From        | `Ritvik Saran S <newsletter@<domain>>`     | Readers see your name; a dedicated mailbox keeps newsletter mail separate |
| Reply-To    | `hello@<domain>` (forwarded to your Gmail) | Replies are welcome, and replies improve deliverability; avoid `noreply@` |
| Return-Path | `bounce@mail.<domain>` (set by MAIL FROM)  | SPF alignment                                                             |

Confirmation and welcome emails use the same From address, so readers learn to trust one sender.

## 8. API contract

All routes are under `/api`. Bodies are JSON and validated by schemas in `packages/shared`.

### 8.1 Public (no auth; live content only)

| Method | Route                                                   | Query / notes                                                                                                                                                                              |
| ------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/projects`                                             | `type`, `tech` (category slugs, comma-separated, match **all**), `q` (title search, case-insensitive), `featured`, `page`, `limit`                                                         |
| GET    | `/projects/:slug`                                       | Adds `categories`, `highlights`, and `series` (live posts, ordered by part)                                                                                                                |
| GET    | `/posts`                                                | `tech`, `q`, `project` (slug), `page`, `limit`                                                                                                                                             |
| GET    | `/posts/:slug`                                          | Adds `project` and `series: { part, total, previous, next }`                                                                                                                               |
| GET    | `/projects/:slug/ai-summary`, `/posts/:slug/ai-summary` | `{ summary, updatedAt }` for a **live** item; 404 if the item isn't live or has no summary. Detail responses include `hasAiSummary: boolean` so the page knows whether to show the button. |
| GET    | `/categories`                                           | With counts of live projects and posts; empty categories hidden                                                                                                                            |
| GET    | `/categories/:slug`                                     | Category only; the tech page uses the list endpoints with `tech=`                                                                                                                          |
| GET    | `/redirects/:entity/:slug`                              | New slug for an old one, or 404                                                                                                                                                            |
| POST   | `/newsletter/subscribe`                                 | `{ email, website }` (`website` is the honeypot). Always **202**                                                                                                                           |
| POST   | `/newsletter/confirm`                                   | `{ token }` → 200, or 400 "link expired or already used"                                                                                                                                   |
| POST   | `/newsletter/unsubscribe`                               | `{ token }`, or a form-encoded one-click POST with `?token=` → 200                                                                                                                         |
| GET    | `/health`                                               |                                                                                                                                                                                            |

### 8.2 Authentication

| Method       | Route                                    | Purpose                                                                                                                  |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| POST         | `/auth/login`                            | `{ username, password }`. With TOTP: sets a 5-minute `pending_2fa` cookie and returns `{ next: "totp" }`; else a session |
| POST         | `/auth/login/totp`                       | `{ code }` (6 digits or a recovery code); needs `pending_2fa` (D1)                                                       |
| GET          | `/auth/google`                           | Redirects to Google with `state`, `nonce` and PKCE challenge                                                             |
| GET          | `/auth/google/callback`                  | Verifies the response, creates a session, redirects to `/admin`                                                          |
| POST         | `/auth/logout`, `/auth/logout-all`       | End the current session, or all sessions                                                                                 |
| GET          | `/auth/me`                               | `{ username, methods, totpEnabled }` or 401                                                                              |
| GET / DELETE | `/auth/sessions[/:id]`                   | List and revoke sessions                                                                                                 |
| POST         | `/auth/password`                         | `{ currentPassword, newPassword }`; ends all other sessions                                                              |
| POST         | `/auth/totp/setup` → `/auth/totp/enable` | QR-code URI, then confirm with a code; returns 10 recovery codes **once** (D1)                                           |
| POST         | `/auth/google/link`                      | Starts the Google flow in "link" mode while signed in                                                                    |

### 8.3 Admin (valid session required; all states visible)

| Method                | Route                                                                                     |
| --------------------- | ----------------------------------------------------------------------------------------- |
| GET / POST            | `/admin/projects` (list filterable by `state=draft\|scheduled\|live`)                     |
| GET / PATCH / DELETE  | `/admin/projects/:id`                                                                     |
| GET / POST            | `/admin/posts`                                                                            |
| GET / PATCH / DELETE  | `/admin/posts/:id`                                                                        |
| POST                  | `/admin/{projects,posts}/:id/test-email` (sends the announcement to the owner only)       |
| POST / PATCH / DELETE | `/admin/categories[/:id]`; POST `/admin/categories/:id/merge` `{ intoId }`                |
| GET / DELETE          | `/admin/subscribers[/:id]` (`status`, `q`, `page`); GET `/admin/subscribers/export` (CSV) |
| GET                   | `/admin/emails?status&page` (outbox: delivery status and errors)                          |
| GET                   | `/admin/audit-log?page`                                                                   |

Admin endpoints live in **separate controllers** from public ones. Public code never branches on "is admin", so a draft or scheduled item can't leak through a forgotten `if`.

### 8.4 Errors

| Status | When                                                                                         |
| ------ | -------------------------------------------------------------------------------------------- |
| 400    | Validation failed (one message per field), or an expired/used newsletter token               |
| 401    | No session, session expired, or wrong credentials (always the generic "Invalid credentials") |
| 403    | Origin or content-type check failed (Section 9.5)                                            |
| 404    | Not found, including drafts and scheduled items requested publicly                           |
| 409    | Duplicate slug, duplicate series part, category in use                                       |
| 423    | Account temporarily locked                                                                   |
| 429    | Rate limit exceeded (`Retry-After` header)                                                   |

## 9. Authentication and security

### 9.1 Account

- Exactly one admin, created by a CLI command (`npm run admin:create -w api`) that prompts for a username and password. **There is no sign-up endpoint.**
- Password policy: 12–128 characters, not containing the username.

### 9.2 Username + password sign-in

```
username + password ──▶ argon2id verify ──▶ TOTP enabled? ──yes──▶ pending_2fa cookie (5 min)
                                                 │                          │
                                                 no                  6-digit code or recovery code
                                                 ▼                          ▼
                                             session ◀──────────────── TOTP verify
```

- Password hashing: **argon2id** (memory-hard).
- Errors never reveal whether the username exists. An unknown user still costs one hash computation, so timing doesn't reveal it either.
- **Lockout:** 5 failed attempts within 15 minutes lock the account for 15 minutes (423). Wrong TOTP codes count too.
- **TOTP (D1):**
  - RFC 6238, 30-second steps, ±1 step tolerance
  - a used step is stored so the same code can't be replayed
  - the secret is encrypted at rest with `TOTP_ENCRYPTION_KEY`
  - 10 single-use recovery codes, stored hashed, shown once

### 9.3 Google sign-in

- OpenID Connect authorization-code flow with **PKCE**, `state` (CSRF) and `nonce` (replay). The ID token's signature, issuer, audience and expiry are verified.
- Accepted only if the token's `sub` equals the stored `User.googleSub`. Google is linked from `/admin/security` while signed in, or on first run via `ADMIN_GOOGLE_EMAIL` when the token has `email_verified = true`.
- Google sign-in relies on Google's own 2-Step Verification. **Recommendation:** turn it on for your Google account.

### 9.4 Sessions

| Property         | Value                                                                         |
| ---------------- | ----------------------------------------------------------------------------- |
| Token            | 32 random bytes (256 bits); only its SHA-256 hash is stored                   |
| Cookie           | `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain` |
| Idle timeout     | 2 hours (sliding, refreshed at most once a minute)                            |
| Absolute timeout | 7 days                                                                        |
| Rotation         | New token at every sign-in                                                    |
| Revocation       | Sign out, sign out everywhere, and a password change ends other sessions      |

Tokens are never placed in `localStorage` or readable by JavaScript.

### 9.5 Request forgery (CSRF)

- `SameSite=Lax` cookies.
- Every non-GET request must be `Content-Type: application/json`, which forces a browser preflight for cross-site requests. If an `Origin` header is present, it must match `SITE_ORIGIN`.
- The one exception is the one-click unsubscribe (7.2), whose token is the authorization.
- Admin writes go through Next.js **Server Actions**, which check the origin themselves.

### 9.6 One origin

Next.js rewrites `/api/auth/*`, `/api/newsletter/*` and the `/api/*/:slug/ai-summary` endpoints to the NestJS API, so the browser only talks to the site's own origin and the session cookie is first-party. Admin pages read data on the Next.js server, which forwards the session cookie. `/internal/revalidate` accepts only requests carrying `REVALIDATE_SECRET`.

### 9.7 Rate limits (per IP, `@nestjs/throttler`)

| Scope                                 | Limit                                                |
| ------------------------------------- | ---------------------------------------------------- |
| `/auth/login`, `/auth/login/totp`     | 5 per minute (+ account lockout)                     |
| Other `/auth/*`                       | 20 per minute                                        |
| `/newsletter/subscribe`               | 5 per hour (+ 1 confirmation per address per 10 min) |
| `/newsletter/confirm`, `/unsubscribe` | 20 per minute                                        |
| `/admin/*`                            | 120 per minute                                       |
| Public reads                          | 300 per minute                                       |

### 9.8 Headers and content safety

- **API:** standard security headers (helmet).
- **Web:** Content-Security-Policy; `X-Frame-Options: DENY`; `Referrer-Policy: strict-origin-when-cross-origin`; HSTS in production.
- **Markdown** is rendered with raw HTML disabled, so written content can't inject scripts.
- **Email templates** escape all content.
- **Admin pages** are never cached (`Cache-Control: no-store`).

### 9.9 Audit log

Recorded with time, IP and user agent:

- **Sign-in and account:** `LOGIN_SUCCESS`, `LOGIN_FAILURE`, `ACCOUNT_LOCKED`, `LOGOUT`, `LOGOUT_ALL`, `PASSWORD_CHANGED`, `TOTP_ENABLED`, `GOOGLE_LINKED`, `SESSION_REVOKED`
- **Content:** `CREATE`, `UPDATE`, `DELETE`, `PUBLISH`, `SCHEDULE`, `UNPUBLISH`, `LAUNCHED` (by the system)
- **Subscribers:** `SUBSCRIBER_DELETED`, `SUBSCRIBERS_EXPORTED`

### 9.10 Configuration

New environment variables, all validated at startup:

| Variable                                                                                                                                 | Purpose                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `SITE_ORIGIN`                                                                                                                            | Public site URL (origin checks, links in emails) |
| `TOTP_ENCRYPTION_KEY`                                                                                                                    | 32 bytes, base64 (D1)                            |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `ADMIN_GOOGLE_EMAIL`                                                  | Google sign-in; if missing, the button is hidden |
| `EMAIL_PROVIDER` (`smtp` \| `ses`), `EMAIL_FROM`, `EMAIL_REPLY_TO`, `SMTP_URL` (dev), `AWS_REGION` (prod; credentials from the IAM role) | Email sending (7.6)                              |
| `NEWSLETTER_TOKEN_SECRET`                                                                                                                | Signs unsubscribe tokens                         |
| `WEB_INTERNAL_URL`, `REVALIDATE_SECRET`                                                                                                  | Launch processor → website cache refresh         |
| `OWNER_TIMEZONE`                                                                                                                         | Scheduling display, default `Asia/Kolkata` (D13) |

`ADMIN_API_KEY` is **removed**.

### 9.11 Threat summary

| Threat                                  | Defence                                                                                      |
| --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Password guessing                       | argon2id, rate limit, lockout, TOTP (D1)                                                     |
| Stolen session cookie                   | `HttpOnly`/`Secure`/`__Host-` cookie, short idle timeout, revocation, sessions list          |
| Cross-site request forgery              | `SameSite`, JSON-only + origin check, Server Action origin check                             |
| Account / subscriber enumeration        | Generic errors, constant-cost failure path, identical subscribe response                     |
| OAuth login CSRF / replay               | `state`, `nonce`, PKCE, `sub` match                                                          |
| Signing up other people / email bombing | Double opt-in, per-IP and per-address limits, honeypot                                       |
| Forged unsubscribe                      | HMAC-signed tokens                                                                           |
| Stored XSS via content                  | Raw HTML disabled in Markdown, escaped email templates, CSP                                  |
| Database leak                           | Hashes only for passwords, recovery codes, session and confirm tokens; TOTP secret encrypted |
| Draft or scheduled content leaking      | Separate public/admin controllers, one "live" query helper, tests                            |
| Duplicate or repeated announcements     | Conditional `launchedAt` claim + `dedupeKey` unique constraint                               |

## 10. Website changes

### 10.1 Static content

`apps/web/src/content/site.ts` is a typed object with:

- name, headline, short and long bio
- experience and education
- skills
- contact details: phone, email, LinkedIn, GitHub, WhatsApp
- resume URL

Home, About, Contact, the header and the footer import it. To change them, edit the file and commit.

### 10.2 Contact page

- **Phone:** `<a href="tel:+919526067536">`, which opens the dialer on phones. Browsers can't open call logs.
- **Email** (`mailto:`), **WhatsApp** (`https://wa.me/919526067536`, D3), **LinkedIn**, **GitHub**.
- Each item has a "copy" button for desktop visitors.

### 10.3 Projects list

- Tabs: **All / Professional / Personal**, with counts.
- Technology chips grouped by category group; selecting several narrows the results (AND).
- Search by title as you type (debounced 300 ms), updating the URL without a full reload.
- Results count, "clear filters", and an empty state.
- The filtered list renders inside `<Suspense>`; data comes from cached functions keyed by the filters.

### 10.4 How projects and posts relate

- **A post is just a post.** It has one page at `/blog/[slug]` and appears in the Blog list, whether or not it belongs to a project.
- **A project can include posts:** a series written about it. The project page shows the project's own content first, then its series underneath. Opening one goes to that post's normal page.
- A post in a series shows where it sits ("Part 2 of 4"), with previous/next links and a link back to the project.

```
/projects/ai-driven-legacy-modernization
┌──────────────────────────────────────────────┐
│ AI-driven Legacy Modernization  [Professional]│
│ Key results · technologies · links           │
│ Case study (the project's own content)       │
│                                              │
│ Series: Writing about this project           │
│   1. Planning the cutover        ───────────────▶ /blog/planning-the-cutover
│   2. The sync layer              ───────────────▶ /blog/the-sync-layer
│   3. Spec-driven AI development  ───────────────▶ /blog/spec-driven-ai-development
└──────────────────────────────────────────────┘

/blog/the-sync-layer
┌──────────────────────────────────────────────┐
│ Part 2 of 3 · AI-driven Legacy Modernization  │
│ TL;DR · article                               │
│ ← Planning the cutover   Spec-driven AI dev → │
└──────────────────────────────────────────────┘
```

### 10.5 Project page (recruiter-first order)

1. Title, Professional/Personal badge, company, role, timeline
2. **Key results** (`highlights`)
3. **✨ AI summary** button, if a summary is saved (10.11)
4. Technologies, as chips linking to `/tech/[slug]`
5. Live and source links
6. Case study (Markdown)
7. **Series:** "Writing about this project", the posts in part order

### 10.6 Blog

- The list gets technology filters and search, like projects.
- A post page shows the **✨ AI summary** button under the TL;DR, if a summary is saved (10.11).
- Posts in a series show "Part 2 of 4 · _AI-driven Legacy Modernization_" with previous/next links.
- A newsletter signup appears at the end of every post.

### 10.7 Technology pages `/tech/[slug]`

The technology name and group, then "Projects using it" and "Posts about it". Prerendered for every category in use and included in the sitemap.

### 10.8 Newsletter UI

- **Signup component**, in three placements:
  - end of each post: _"Enjoyed this? Get the next one in your inbox."_
  - home page: _"New posts and projects, straight to your inbox. No spam, unsubscribe anytime."_
  - footer: compact
- **Form states:** idle, sending, "Check your inbox ✉️", and an error. It works without JavaScript (a plain form POST to a Server Action).
- **Confirm and unsubscribe pages:** friendly copy, one clear button, and an explanation if the link has expired with a way to get a new one.

### 10.9 Header and footer

- Navigation: Projects · Blog · About · Contact.
- A **Resume** button when `resumeUrl` is set (D9).

### 10.10 Admin UI

- **Layout:** a sidebar (Dashboard, Projects, Posts, Categories, Subscribers, Security) and the signed-in user with a sign-out button.
- **Dashboard:**
  - **Up next:** scheduled items with go-live times
  - **Drafts**
  - recently live items
  - subscriber count
  - failed emails, if any
- **Editor:**
  - form fields; Markdown editor with live preview (same `Markdown` component as the site)
  - slug generated from the title until edited by hand; changing a live slug asks for confirmation (D5)
  - category multi-select that can create categories on the fly
  - post editor: project select + part number
  - status badge (Draft / Scheduled for … / Live)
  - **AI summary** field with a character counter and a preview that plays the same animation visitors see
  - actions: **Save draft**, **Publish now**, **Schedule…**, **Cancel schedule**, **Unpublish**, **Delete** (confirmed), **View on site**
  - **"Email subscribers when this goes live"** checkbox, on by default and locked once launched; **Send test email to me**
  - a warning before leaving with unsaved changes
- **Saving** goes through Next.js **Server Actions**:
  1. Validate with the shared schema (instant field errors).
  2. Call the admin API, forwarding the session cookie.
  3. Call `updateTag(...)` for the affected tags.
- **Route protection:** each `/admin/*` page (except login) checks `/api/auth/me` on the server and redirects to the login page if signed out. The API enforces sessions independently, so the page check is for UX only.

### 10.11 AI summary

A one-click summary for readers in a hurry, styled like a search engine's AI overview. The text is **written and saved in advance** (D14), not generated live, so it is instant, free, and exactly what you approved.

**Behaviour**

1. The project or post page shows a pill button: **✨ AI summary**. It is hidden if no summary is saved.
2. On click, the page fetches the summary from the API (`GET /api/{projects,posts}/:slug/ai-summary`, through the website's own origin). It isn't part of the initial page load, which keeps pages light.
3. A panel expands with the animation below, then shows the text.
4. Clicking again collapses it. A second open replays a short version of the reveal; there's no second fetch.

**Animation** (CSS only, no animation library)

| Step     | Duration                                         | What the visitor sees                                                                                                                 |
| -------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Thinking | at least 700 ms, even if the data arrives sooner | A sparkle icon gently pulsing, "Generating summary…", and 3–4 grey skeleton lines with a moving gradient shimmer in the accent colour |
| Reveal   | about 1–1.5 s total                              | The text fades in word by word (staggered), like it's being written; bullets appear one after another                                 |
| Done     |                                                  | Full text, a small label "AI summary · may not capture every detail", and a collapse control                                          |

**Rules**

- `prefers-reduced-motion`: no shimmer and no word-by-word reveal; the text simply appears.
- Accessibility: the button has `aria-expanded`; the panel is an `aria-live="polite"` region, so screen readers announce the text once it is ready.
- If the request fails: "Couldn't load the summary" with a **Try again** link. The rest of the page is unaffected.
- Caching: the endpoint's response is cached like other content and is refreshed when the item is saved (same tags).
- Not included in newsletter emails, which already carry the TL;DR or summary.

## 11. Non-functional requirements

| Area            | Requirement                                                                                                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Performance     | Public pages are served from cache; filtered views render on the server with cached data; admin is uncached; email sending never blocks a request                                                                            |
| Reliability     | Scheduled items go live within ~1 minute; emails are retried with backoff and never duplicated; nothing is lost on restart (outbox)                                                                                          |
| Accessibility   | Keyboard-usable controls with visible focus; labelled fields; WCAG AA contrast; tab/chip state announced; emails readable without images                                                                                     |
| SEO             | Canonical URLs; sitemap includes `/contact` and `/tech/*`; `/admin` and `/newsletter/*` are `noindex`; 308 for old tag URLs and changed slugs                                                                                |
| Privacy         | Subscribers: email + consent record only; no tracking pixels; one-click unsubscribe; owner can delete a subscriber                                                                                                           |
| Maintainability | Existing layering (CLAUDE.md). New modules: `categories`, `auth`, `users`, `audit`, `publishing` (launch processor), `newsletter`, `email`, and admin controllers                                                            |
| Testing         | Unit tests for rules (states, launch claim, series, slug redirect, lockout, TOTP, token expiry, retry backoff); e2e tests for every 🔒 acceptance criterion and every newsletter AC, using Mailpit's API to read sent emails |

## 12. Acceptance criteria

**Content and data**

- [ ] AC1. Existing projects and posts survive the migration with their dates, and their old technologies and tags become categories.
- [ ] AC2. 🔒 A draft or scheduled project or post is never returned by any public endpoint or page: by slug, list, series, tech page or sitemap.
- [ ] AC3. Two posts can't share the same part number in one project (409).
- [ ] AC4. Deleting a project keeps its posts, now without a series.
- [ ] AC5. A category in use can't be deleted; merging moves all its links to the target.
- [ ] AC6. After a live item's slug changes, the old URL redirects (308) to the new one.

**Public site**

- [ ] AC7. `/projects?type=professional&tech=kafka` shows only live professional projects tagged Kafka, and the URL reproduces the view when shared.
- [ ] AC8. Searching "saas" on Projects narrows the list without a full page reload.
- [ ] AC9. A project page lists its series posts in part order; a post page shows "Part N of M" with working previous/next links.
- [ ] AC10. `/tech/nestjs` lists every live project and post using NestJS.
- [ ] AC11. On a phone, tapping the phone number on `/contact` opens the dialer with the number filled in.
- [ ] AC12. Home, About and Contact don't call the API for their text (only the Home lists are live).

**Admin and security**

- [ ] AC13. 🔒 Every `/api/admin/*` route returns 401 without a valid session.
- [ ] AC14. 🔒 A wrong password and an unknown username return the same 401 message.
- [ ] AC15. 🔒 The 6th failed attempt within 15 minutes returns 423, and a correct password is refused until the lock expires.
- [ ] AC16. 🔒 With TOTP enabled, the right password alone doesn't create a session, and a reused code is rejected (if D1 = yes).
- [ ] AC17. 🔒 Google sign-in with an account other than the linked one is refused.
- [ ] AC18. 🔒 The session cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, and stops working after sign-out, 2 hours idle, or 7 days.
- [ ] AC19. 🔒 A cross-origin POST with the session cookie is rejected (403).
- [ ] AC20. Saving in the admin makes the change visible on the next public page load.
- [ ] AC21. Every sign-in attempt, content change and launch appears in the audit log.
- [ ] AC22. `ADMIN_API_KEY` and the profile endpoints no longer exist.

**Scheduling**

- [ ] AC23. A post scheduled for time T is not visible anywhere before T, and becomes visible within 2 minutes after T with nobody signed in.
- [ ] AC24. Scheduling, rescheduling, cancelling (back to draft) and unpublishing work the same for projects and posts.

**Newsletter**

- [ ] AC25. Subscribing sends a confirmation email. The address receives no newsletters until confirmed; the link expires after 48 hours and works only once.
- [ ] AC26. 🔒 The subscribe response is identical for a new, pending, active or unsubscribed address.
- [ ] AC27. When a new post or project goes live, each active subscriber receives exactly one email. Editing it, or unpublishing and republishing it, sends nothing.
- [ ] AC28. A scheduled item's emails go out when it goes live, not when it is scheduled.
- [ ] AC29. Every newsletter email has an HTML and a plain-text part, an unsubscribe link, and `List-Unsubscribe` + one-click headers; the one-click POST unsubscribes.
- [ ] AC30. Pending and unsubscribed addresses receive no newsletters.
- [ ] AC31. A failed send is retried with backoff up to 5 times; no email is ever delivered twice for the same `dedupeKey`.
- [ ] AC32. With "Email subscribers" unchecked, going live sends no emails.
- [ ] AC33. 🔒 The subscribe endpoint enforces its rate limits, and a filled honeypot gets a fake success with no email sent.
- [ ] AC34. Content that was live before the migration is never announced.

**AI summary**

- [ ] AC35. The ✨ AI summary button appears only on items with a saved summary, and the summary text is not in the initial page HTML.
- [ ] AC36. Clicking it shows the thinking state for at least 700 ms, then reveals the saved text; with reduced motion enabled, the text appears without animation.
- [ ] AC37. 🔒 The summary of a draft or scheduled item is never returned by the public endpoint (404).
- [ ] AC38. Editing the summary in the admin updates what visitors see on their next click.

## 13. Rollout plan

Each phase ends with lint, tests, e2e and a build passing, plus Conventional Commits. `docs/architecture.md` is updated in the same phase.

| Phase                          | Scope                                                                                                                                                                                                                        | Needs decisions | Done when                       |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------- |
| **1. Data model & publishing** | Category; project type/company/highlights/aiSummary; post aiSummary; `ContentStatus` + states for both entities; series; SlugRedirect; `launchedAt`/`notifySubscribers`; migration (5.3); shared schemas; public API filters | D5–D8           | AC1–AC6, AC23 (visibility part) |
| **2. Static pages**            | `content/site.ts`; Home/About read it; `/contact`; profile module and tables removed                                                                                                                                         | D3, D9          | AC11, AC12                      |
| **3. Public site**             | Project tabs, filters and search; project page order; series UI; `/tech/[slug]`; blog filters; tag redirects; sitemap; AI summary button, animation and endpoint                                                             | none            | AC7–AC10, AC35–AC37             |
| **4. Auth backend**            | User, Session, AuditLog; argon2id; TOTP (if D1); Google OIDC; guards; rate limits; headers; `admin:create` CLI; remove the API key                                                                                           | D1, D2          | AC13–AC19, AC22                 |
| **5. Admin UI & scheduling**   | Login, dashboard, editors with preview and scheduling, categories, security page; Server Actions + `updateTag`; launch processor + `/internal/revalidate`                                                                    | D13             | AC20, AC21, AC23, AC24, AC38    |
| **6. Newsletter & email**      | Subscriber + EmailOutbox; `EmailSender` (SMTP/Mailpit + production provider); React Email templates; signup UI, confirm/unsubscribe pages; announcements; test email; admin subscribers page                                 | D10–D12         | AC25–AC34                       |
| **7. Hardening & docs**        | CSP, `robots.txt`, accessibility pass, README (incl. Google and email setup) and architecture update                                                                                                                         | none            | All ACs ticked                  |

## 14. Decisions

| ID  | Question                                                                                 | Recommendation                                                                                                                                                                                                                                                                  | Answer                   |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| D1  | Also require an authenticator code (TOTP) for username/password sign-in?                 | **Yes.** It's the strongest single protection for the password path; Google sign-in stays one click.                                                                                                                                                                            | _pending_                |
| D2  | Google sign-in needs an OAuth client from Google Cloud Console (only you can create it). | Build it; the Google button stays hidden until the keys exist. Setup steps go in the README.                                                                                                                                                                                    | _pending_                |
| D3  | Show phone +91 95260 67536 publicly? Add WhatsApp?                                       | Yes to both, as requested; scraping is a known trade-off.                                                                                                                                                                                                                       | _pending_                |
| D4  | Image uploads in v1?                                                                     | **No.** Image URLs in v1; uploads (e.g. S3) in a later spec.                                                                                                                                                                                                                    | _pending_                |
| D5  | Keep old URLs working when a slug changes?                                               | **Yes**, via `SlugRedirect`.                                                                                                                                                                                                                                                    | _pending_                |
| D6  | Deleting a project with series posts?                                                    | **Unlink** the posts and keep them.                                                                                                                                                                                                                                             | _pending_                |
| D7  | Replace post tags with categories?                                                       | **Yes**, one vocabulary for the whole site.                                                                                                                                                                                                                                     | _pending_                |
| D8  | Add `highlights` (key results) to projects?                                              | **Yes**: recruiters read these first.                                                                                                                                                                                                                                           | _pending_                |
| D9  | Resume PDF for the header button?                                                        | Export `resume.tex` to PDF and put it in `apps/web/public/`.                                                                                                                                                                                                                    | _pending_                |
| D10 | Production email provider?                                                               | Amazon SES                                                                                                                                                                                                                                                                      | **Amazon SES** ✅        |
| D11 | Announcement emails: teaser + link, or the full article?                                 | **Teaser + link.** Renders reliably everywhere and brings readers to the site.                                                                                                                                                                                                  | _pending_                |
| D12 | Sender identity?                                                                         | From `Ritvik Saran S <newsletter@<domain>>`, Reply-To `hello@<domain>` (7.6). Needs a domain: e.g. `ritviksaran.dev`, `ritviksaran.com` or `codebyritvik.dev` (matches your Gmail handle). Check availability; `.dev` is HTTPS-only by design, a good fit for a developer site. | _pending: which domain?_ |
| D13 | Timezone for scheduling?                                                                 | `Asia/Kolkata`, configurable.                                                                                                                                                                                                                                                   | _pending_                |
| D14 | Where does the AI summary text come from?                                                | Generate it with an AI model from the content, review it, then save it, so the "AI summary" label stays truthful. Later: a **Generate** button in the editor (e.g. Claude via Amazon Bedrock) that drafts it for you to edit; still saved, never live.                          | _pending_                |

## 15. Out of scope / later

Image uploads; a contact form; bounce/complaint webhooks; manual newsletter campaigns and digests; passkeys (WebAuthn); multiple users; deployment. See the suggestions under review in chat for additional candidates (RSS, OG images, code highlighting, and more).
