# Spec 001: Admin CMS, publishing, newsletter, media and sign-in

|               |                                           |
| ------------- | ----------------------------------------- |
| **Status**    | v4.1, built (phases 1–7); deployment next |
| **Owner**     | Ritvik                                    |
| **Created**   | 2026-12-05                                |
| **Builds on** | [Architecture](../architecture.md)        |
| **Domain**    | `ritviksaran.dev`                         |
| **Decisions** | [Section 16](#16-decisions)               |

**Changelog**

- v4.1 (2026-12-05), during the build:
  - The website's server-side API requests carry the shared `INTERNAL_SECRET` and are exempt from per-IP rate limits (they all come from one IP).
  - The CSP allows images from any https host (posts may embed them), not only the bucket.
  - Posts can be imported from Markdown with front matter ([writing guide](../writing-guide.md)).
- v4 (2026-12-05):
  - Google is the primary, one-click sign-in; authenticator codes removed; sessions last up to 30 days; email alert on password sign-in.
  - Phone number removed from Contact.
  - Images and the resume are stored in S3 and served through presigned URLs (Section 8).
  - Deleting a project deletes its series posts.
  - Scheduling uses the browser's timezone, falling back to IST, and is stored in UTC.
  - Added suggestions S1–S8: code highlighting, link-preview images, resume button and availability banner, autosave, private preview links, RSS, "Copy for Medium/Hashnode", table of contents and reading progress.
  - Blog formatting standard (Section 9).
- v3.1: domain `ritviksaran.dev`. v3: AI summary; Amazon SES. v2: scheduling, newsletter, series. v1: first draft.

## 1. Summary

Turn the portfolio into a small CMS for one author:

- **Sign-in:** one click with Google; username + password as a backup.
- **Content:** projects, blog posts and categories (technologies) are written in an admin area, with image uploads to S3.
- **Publishing:** each item is a **draft**, **scheduled** or **live**. Drafts can be shared privately with a preview link.
- **Newsletter:** readers subscribe and verify their email, and get one friendly email per **new** post or project.
- **Recruiter-friendly projects:** **Professional** and **Personal**, filterable by technology and searchable by name.
- **Series:** posts can form an ordered series attached to a project.
- **Reading experience:** well-formatted posts with code highlighting, a table of contents, link-preview images, an on-demand **AI summary**, and RSS.
- **Fixed pages:** Home, About and Contact are static (text in code). The resume is a PDF you can replace from the admin.

## 2. Goals and non-goals

### Goals

| ID  | Goal                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------- |
| G1  | Secure sign-in for a single admin: one click with Google, username + password as backup                   |
| G2  | Create, edit, unpublish and delete projects, posts, categories, images and the resume from a web UI       |
| G3  | A recruiter can find relevant work in under 3 clicks: by type (professional/personal), technology or name |
| G4  | Posts can be grouped into an ordered series tied to a project                                             |
| G5  | Home, About and Contact are static and edited in code                                                     |
| G6  | Saved changes are visible on the next page load, with no waiting for a cache timer                        |
| G7  | Projects and posts can be saved as drafts, shared privately, or scheduled to go live automatically        |
| G8  | Readers can subscribe with a verified email and receive one announcement per new post or project          |
| G9  | Long-form content reads like a well-made technical blog (Section 9)                                       |

### Non-goals (v1)

- More than one user, roles or permissions
- Public comments or likes
- Emails for **updates** to existing content, manual campaigns, or digests
- Open/click tracking in emails
- A contact form; a public phone number
- Live updates in tabs that are already open
- Server-side image resizing or a CDN (Section 8.6 explains why it isn't needed yet)
- Deployment and hosting (the untracked `deploy/` folder is not part of this spec)

## 3. Users and journeys

**Recruiter**

1. Opens the home page, sees the "Open to opportunities" banner and the headline.
2. Goes to **Projects**, selects **Professional**, then **Kafka**.
3. Opens a project: key results first, the **✨ AI summary** for a quick read, then the case study.
4. Reads a post from the project's series.
5. Downloads the **Resume**, or goes to **Contact** and emails you.

**Reader**

1. Finishes a post and sees "Get the next one in your inbox".
2. Subscribes, confirms from the email, and gets a welcome email.
3. Later receives "New post: …" with the TL;DR and a **Read the post** button; can unsubscribe in one click.

**Owner (admin)**

1. Clicks **Sign in with Google** at `/admin/login` and is in. The session lasts up to 30 days.
2. Writes a post with images (paste or drag them in), links it to a project as "Part 3", and picks categories. Autosave protects unsaved work.
3. Sends a private preview link to a friend for feedback.
4. Schedules it for Monday 09:00 (local time).
5. At 09:00 it goes live by itself, the site refreshes, and subscribers get the email.
6. Uses **Copy for Medium/Hashnode** to cross-post, then pastes those URLs back into the post.

## 4. Site map

### Public

| URL                        | Type                     | Content                                                                                    |
| -------------------------- | ------------------------ | ------------------------------------------------------------------------------------------ |
| `/`                        | Static text + live lists | Availability banner, hero, skills, featured projects, latest posts, newsletter signup      |
| `/projects`                | Live                     | Professional / Personal / All tabs, technology filter, name search                         |
| `/projects/[slug]`         | Live                     | Key results, AI summary, role, company, timeline, technologies, case study, series         |
| `/blog`                    | Live                     | Posts with technology filter and search                                                    |
| `/blog/[slug]`             | Live                     | TL;DR, AI summary, table of contents, article, series navigation, cross-post links, signup |
| `/tech/[slug]`             | Live                     | Everything that uses one technology: projects + posts                                      |
| `/about`                   | Static                   | Long bio, experience, skills, education                                                    |
| `/contact`                 | Static                   | Email (opens the mail app), LinkedIn, GitHub                                               |
| `/resume`                  | Redirect                 | The current resume PDF (Section 8.5)                                                       |
| `/media/[...key]`          | Redirect                 | Images (Section 8.4)                                                                       |
| `/preview/[entity]/[id]`   | Live, `noindex`          | A draft or scheduled item, with a valid preview token (Section 6.5)                        |
| `/newsletter/confirm`      | Live, `noindex`          | "Confirm your subscription" button                                                         |
| `/newsletter/unsubscribe`  | Live, `noindex`          | "Unsubscribe" button, with an undo                                                         |
| `/rss.xml`                 | Live                     | Feed of the 20 latest posts (S6)                                                           |
| `/sitemap.xml`             | Live                     | All public pages, including `/contact` and `/tech/*`                                       |
| `opengraph-image` per page | Generated                | Link-preview images (S2)                                                                   |

- The footer has a compact newsletter signup and the RSS link.
- Filters live in the URL so links can be shared, e.g. `/projects?type=professional&tech=kafka&q=saas`.
- The old `/blog/tags/[tag]` redirects permanently (308) to `/tech/[slug]`.

### Admin (never indexed: `noindex` + `robots.txt` disallow)

| URL                                           | Purpose                                                                           |
| --------------------------------------------- | --------------------------------------------------------------------------------- |
| `/admin/login`                                | **Sign in with Google** button; a "Use password instead" link                     |
| `/admin`                                      | Dashboard: up next (scheduled), drafts, recently live, subscribers, failed emails |
| `/admin/projects/new`, `/admin/projects/[id]` | Project editor                                                                    |
| `/admin/posts/new`, `/admin/posts/[id]`       | Post editor                                                                       |
| `/admin/categories`                           | Create, rename, regroup, merge, delete                                            |
| `/admin/media`                                | Uploaded images: thumbnails, alt text, copy link, delete                          |
| `/admin/subscribers`                          | Counts, list, search, delete, CSV export, recent deliveries                       |
| `/admin/settings`                             | Upload or replace the resume PDF                                                  |
| `/admin/security`                             | Change password, active sessions, recent sign-ins                                 |

Admin pages address content by **id**, not slug, because the slug is editable.

## 5. Data model

### 5.1 Entities

```
Category ─┬─< ProjectCategory >─ Project ─< Post (series; deleted with the project)
          └─< PostCategory    >───────────── Post
Media ─< Project.coverImage, Post.coverImage   (images and resume PDFs in S3)
User ─< Session            User ─< AuditLog
Subscriber ─< EmailOutbox
```

```prisma
enum ContentStatus    { DRAFT PUBLISHED }            // "scheduled" is derived (Section 6.1)
enum ProjectType      { PROFESSIONAL PERSONAL }
enum CategoryGroup    { LANGUAGE FRONTEND BACKEND DATA CLOUD AI TOOLING OTHER }
enum SubscriberStatus { PENDING ACTIVE UNSUBSCRIBED }
enum EmailStatus      { QUEUED SENT FAILED }
enum MediaKind        { IMAGE RESUME }
enum MediaStatus      { PENDING READY }

model Category {
  id        Int           @id @default(autoincrement())
  slug      String        @unique                  // "nestjs"
  name      String        @unique                  // "NestJS"
  group     CategoryGroup @default(OTHER)
  projects  Project[]
  posts     Post[]
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt
}

model Project {
  // existing: id, slug, title, summary, content, role, repoUrl, liveUrl,
  //           featured, sortOrder, startedAt, endedAt, timestamps
  type              ProjectType   @default(PERSONAL)
  company           String?                          // required when PROFESSIONAL
  highlights        String[]                         // up to 5 key results (D8)
  aiSummary         String?                          // loaded on click (9.3)
  coverImageId      Int?                             // replaces coverImageUrl
  coverImage        Media?        @relation("ProjectCover", fields: [coverImageId], references: [id], onDelete: SetNull)
  status            ContentStatus @default(DRAFT)
  publishedAt       DateTime?                        // UTC go-live time; future = scheduled
  notifySubscribers Boolean       @default(true)
  launchedAt        DateTime?                        // when go-live side effects ran (6.4)
  previewVersion    Int           @default(0)        // bump to revoke preview links (6.5)
  categories        Category[]                       // replaces techStack String[]
  posts             Post[]

  @@index([status, publishedAt])
}

model Post {
  // existing: id, slug, title, excerpt, content, canonicalUrl, mediumUrl,
  //           hashnodeUrl, publishedAt, timestamps
  status            ContentStatus @default(DRAFT)
  aiSummary         String?
  coverImageId      Int?
  coverImage        Media?        @relation("PostCover", fields: [coverImageId], references: [id], onDelete: SetNull)
  notifySubscribers Boolean       @default(true)
  launchedAt        DateTime?
  previewVersion    Int           @default(0)
  categories        Category[]                       // replaces tags String[] (D7)
  projectId         Int?
  project           Project?      @relation(fields: [projectId], references: [id], onDelete: Cascade)  // D6
  seriesOrder       Int?                             // "Part N"; only with projectId

  @@unique([projectId, seriesOrder])
}

model Media {
  id            Int         @id @default(autoincrement())
  kind          MediaKind
  key           String      @unique                // S3 object key, e.g. images/2026/12/<uuid>.webp
  contentType   String
  sizeBytes     Int
  width         Int?
  height        Int?
  alt           String      @default("")           // required before use in content (accessibility)
  status        MediaStatus @default(PENDING)
  createdAt     DateTime    @default(now())
  projectCovers Project[]   @relation("ProjectCover")
  postCovers    Post[]      @relation("PostCover")
}

model SlugRedirect {                                 // D5
  id       Int    @id @default(autoincrement())
  entity   String                                    // "project" | "post"
  fromSlug String
  entityId Int
  @@unique([entity, fromSlug])
}

model Subscriber {
  id               Int              @id @default(autoincrement())
  email            String           @unique          // trimmed, lowercased
  status           SubscriberStatus @default(PENDING)
  confirmTokenHash String?          @unique          // SHA-256 of the emailed token
  confirmExpiresAt DateTime?
  consentAt        DateTime
  consentIp        String?
  confirmedAt      DateTime?
  unsubscribedAt   DateTime?
  createdAt        DateTime         @default(now())
  updatedAt        DateTime         @updatedAt
  emails           EmailOutbox[]
}

model EmailOutbox {
  id            Int         @id @default(autoincrement())
  dedupeKey     String      @unique                  // e.g. "announce:post:12:sub:5"
  subscriberId  Int?
  subscriber    Subscriber? @relation(fields: [subscriberId], references: [id], onDelete: Cascade)
  to            String
  template      String                               // confirm | welcome | new-post | new-project | test | signin-alert
  payload       Json
  status        EmailStatus @default(QUEUED)
  attempts      Int         @default(0)
  nextAttemptAt DateTime    @default(now())
  lastError     String?
  providerId    String?
  sentAt        DateTime?
  createdAt     DateTime    @default(now())

  @@index([status, nextAttemptAt])
}

model User {
  id           Int       @id @default(autoincrement())
  username     String    @unique
  email        String                                // where sign-in alerts go
  passwordHash String?                               // argon2id
  googleSub    String?   @unique                     // Google's permanent account id
  failedLogins Int       @default(0)
  lockedUntil  DateTime?
  sessions     Session[]
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
}

model Session {
  id         String   @id                            // SHA-256 of the cookie token
  userId     Int
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  method     String                                  // "google" | "password"
  ip         String?
  userAgent  String?
  createdAt  DateTime @default(now())
  lastSeenAt DateTime @default(now())
  expiresAt  DateTime
}

model AuditLog {
  id        Int      @id @default(autoincrement())
  userId    Int?
  action    String                                   // see 11.8
  entity    String?
  entityId  Int?
  ip        String?
  userAgent String?
  metadata  Json?
  createdAt DateTime @default(now())
  @@index([createdAt])
}
```

`Profile` and `Experience` are **removed**; their content moves to code (Section 12.1).

### 5.2 Rules

| Rule                                                                          | Enforced in                           |
| ----------------------------------------------------------------------------- | ------------------------------------- |
| A `PROFESSIONAL` project must have a `company`                                | Shared schema (refinement)            |
| `seriesOrder` requires `projectId`; unique per project                        | Schema + DB constraint (409 on clash) |
| Only **live** items (6.1) are returned by public endpoints                    | One shared repository query helper    |
| **Deleting a project deletes its series posts** (D6); the UI lists them first | DB `onDelete: Cascade` + confirmation |
| A category in use can't be deleted; merge it instead                          | Service → 409                         |
| Changing a live item's slug records a `SlugRedirect` (D5)                     | Service, in one transaction           |
| `highlights`: at most 5 entries, each up to 160 characters                    | Shared schema                         |
| `aiSummary`: up to 1,200 characters, simple Markdown                          | Shared schema                         |
| All timestamps are stored in **UTC**                                          | Prisma `DateTime` (timestamptz)       |
| An email is sent at most once per `dedupeKey`                                 | DB unique constraint                  |

### 5.3 Data migration

1. Create a category for every distinct value in `Project.techStack` and `Post.tags` (generated slug, group `OTHER`; you regroup them in the admin), link them, then drop the old columns.
2. Set existing items to `PUBLISHED`, keeping their dates, and set `launchedAt = now()`, so **nothing already published is ever announced**.
3. Classify: the two TeamLease projects become `PROFESSIONAL` with company `TeamLease Services Limited`; `portfolio-platform` becomes `PERSONAL`.
4. `coverImageUrl` is empty for all current projects, so it is dropped.
5. Move profile and experience content into `apps/web/src/content/site.ts`, then drop those tables.

## 6. Publishing and scheduling

### 6.1 States

Only `status` and `publishedAt` are stored; what the admin shows is derived from them. This applies identically to projects and posts.

| Shown in admin | `status`    | `publishedAt`      | Public?                |
| -------------- | ----------- | ------------------ | ---------------------- |
| **Draft**      | `DRAFT`     | any                | No (preview link only) |
| **Scheduled**  | `PUBLISHED` | in the future      | No, until that time    |
| **Live**       | `PUBLISHED` | now or in the past | Yes                    |

### 6.2 Editor actions

| Action              | Effect                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------- |
| **Save draft**      | `status = DRAFT`                                                                         |
| **Publish now**     | `status = PUBLISHED`, `publishedAt = now`                                                |
| **Schedule…**       | Pick a date and time; must be at least 2 minutes ahead                                   |
| **Reschedule**      | Change the time of a scheduled item                                                      |
| **Cancel schedule** | Back to draft                                                                            |
| **Unpublish**       | A live item goes back to draft: its URL returns 404 and it leaves lists, RSS and sitemap |

Editing a live item doesn't change `publishedAt` and doesn't email anyone.

### 6.3 Timezone

- The date picker uses **the browser's timezone**. Browsers report it without any permission prompt; no location access is needed.
- If the browser doesn't provide one, it falls back to **Asia/Kolkata (IST)**.
- The picker always shows the zone, e.g. "Mon 8 Dec, 09:00 IST".
- The browser converts the chosen time to UTC before sending it; the **API stores and compares only UTC**.

### 6.4 Going live: the launch processor

```
every minute (and immediately after "Publish now"):
  for each project/post where status = PUBLISHED and publishedAt <= now and launchedAt is null:
    1. claim:   UPDATE … SET launchedAt = now() WHERE id = ? AND launchedAt IS NULL   (0 rows → skip)
    2. refresh: POST {WEB_INTERNAL_URL}/internal/revalidate (secret header) → revalidateTag(…)
    3. if notifySubscribers: queue one email per ACTIVE subscriber (dedupeKey "announce:<entity>:<id>:sub:<id>")
```

- **Idempotent:** the conditional claim plus `dedupeKey` means a crash or double run never announces twice.
- **New, not updates:** `launchedAt` is set once and never cleared.
- **Timing:** within about one minute. The site's `cacheLife('minutes')` is a safety net if the refresh call fails.
- Runs with `@nestjs/schedule` in the API process.

### 6.5 Private preview links (S5)

- **Share preview** in the editor creates `/preview/{project|post}/<id>?token=…`.
- The token is an HMAC (`PREVIEW_TOKEN_SECRET`) of the entity, id, `previewVersion` and an expiry 7 days ahead. It needs no storage and can't be guessed or altered.
- The page renders the current saved version, with a banner "Preview: not published yet", `noindex`, and no caching.
- **Revoke preview links** bumps `previewVersion`, which invalidates every link already shared.

### 6.6 Website cache refresh

| Trigger                  | Mechanism                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Owner saves in the admin | Server Action → `updateTag(...)` (immediate)                                                                                               |
| Scheduled item goes live | API → web `POST /internal/revalidate` (secret header) → `revalidateTag(tag, { expire: 0 })`; exact Next 16 API confirmed at implementation |

## 7. Newsletter and email

### 7.1 Subscribing (double opt-in)

```
form (email + hidden honeypot) ─▶ POST /newsletter/subscribe ─▶ always "Check your inbox"
                     new or PENDING ──┤── ACTIVE: do nothing (don't reveal it)
                                      ▼
            confirmation email → /newsletter/confirm?token=…  (48 h, single use)
                                      ▼
            "Confirm subscription" button → POST /newsletter/confirm → ACTIVE + welcome email
```

- Confirmation is a **button**, not just opening the link, because email security scanners open links automatically.
- **Same response for every address.**
- **Limits:** 5 subscribe requests per hour per IP; 1 confirmation email per address per 10 minutes; a honeypot field (bots get a fake success).
- Unconfirmed subscribers are deleted after 7 days. Someone who unsubscribed can subscribe again; they go through confirmation again.

### 7.2 Unsubscribing

- Every newsletter email has an **Unsubscribe** link (a page with a button), plus `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers (RFC 8058). Gmail and Yahoo require these.
- The token is an HMAC of the subscriber id (`NEWSLETTER_TOKEN_SECRET`). The one-click endpoint accepts the form-encoded POST that mail clients send.
- Unsubscribed addresses are kept as `UNSUBSCRIBED` so they're never emailed again. The owner can delete a subscriber completely.

### 7.3 What we store

The email address, status, consent time and IP, and confirmation/unsubscribe times. No names, no tracking. A one-line privacy note sits under each signup form.

### 7.4 Emails

| Template       | Sent when                        | Content                                                                                              |
| -------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `confirm`      | Someone subscribes               | "One click to confirm", the button, "ignore this if it wasn't you", expiry                           |
| `welcome`      | Confirmation succeeds            | What to expect, plus the 3 latest posts                                                              |
| `new-post`     | A post goes live                 | Cover image (if any), title, **TL;DR**, reading time, technologies, "Part N of M", **Read the post** |
| `new-project`  | A project goes live              | Cover image, title, type + company, summary, key results, technologies, **See the project**          |
| `test`         | Owner clicks "Send test email"   | The announcement for a draft, sent only to the owner, subject prefixed `[TEST]`                      |
| `signin-alert` | Someone signs in with a password | Time, approximate location from IP (country), browser; "Not you? Change your password"               |

- **Teaser, not the full article (D11).**
- **Design:** on-brand accent colour, single column, readable on phones, dark-mode friendly, first-person sign-off.
- **Every email** has an HTML and a plain-text version, a footer explaining why it was received, and an unsubscribe link (newsletter emails).
- **Built with React Email** (TSX → HTML + text), previewable in the browser during development.
- **Images in emails** use absolute `https://ritviksaran.dev/media/…` URLs (8.4), which keep working because they redirect to fresh presigned URLs.

### 7.5 Sending

```
EmailOutbox (QUEUED) ─▶ sender job (every 10 s, batch of 20, provider rate limit)
      success ─▶ SENT        failure ─▶ retry after 1 m, 5 m, 30 m, 2 h, 12 h ─▶ FAILED
```

- An `EmailSender` interface with one implementation per provider (the Strategy pattern):
  - `smtp` → **Mailpit** in docker-compose for development, with an inbox at `http://localhost:8025`. No real email leaves a dev machine.
  - `ses` → **Amazon SES** in production (D10).

### 7.6 Amazon SES setup

| Step                 | What and why                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Domain            | `ritviksaran.dev`. SES can't send as a Gmail address; Gmail's DMARC policy would junk or reject it.                                        |
| 2. Verify in SES     | Region **ap-south-1 (Mumbai)**, **Easy DKIM** (3 CNAME records): every email is signed by the domain.                                      |
| 3. Custom MAIL FROM  | `mail.ritviksaran.dev` (MX + SPF TXT), so SPF passes **and aligns**.                                                                       |
| 4. DMARC             | TXT at `_dmarc.ritviksaran.dev`: start with `p=none` + reports, then `p=quarantine`. Required by Gmail and Yahoo for bulk senders.         |
| 5. Leave the sandbox | New accounts can only email verified addresses (200 a day). Request production access, describing double opt-in and one-click unsubscribe. |
| 6. Credentials       | An IAM role allowing only `ses:SendEmail` for that identity. No access keys in files.                                                      |
| 7. Bounces (later)   | A configuration set → SNS for automatic suppression. Until then, SES's account-level suppression list applies.                             |

| Header      | Value                                             |
| ----------- | ------------------------------------------------- |
| From        | `Ritvik Saran S <newsletter@ritviksaran.dev>`     |
| Reply-To    | `hello@ritviksaran.dev` (forwarded to your Gmail) |
| Return-Path | `bounce@mail.ritviksaran.dev` (via MAIL FROM)     |

## 8. Images and files (S3)

### 8.1 Storage

- **Bucket:** one **private** S3 bucket (Block Public Access on, SSE-S3 encryption) in ap-south-1.
- **Object keys** are generated by the server, never taken from the filename:
  - `images/<yyyy>/<mm>/<uuid>.<ext>`
  - `resumes/<uuid>.pdf`
- **Allowed files:**

  | Kind     | Types                | Max size |
  | -------- | -------------------- | -------- |
  | `IMAGE`  | JPEG, PNG, WebP, GIF | 5 MB     |
  | `RESUME` | PDF                  | 2 MB     |

  **SVG is not allowed**, because it can contain scripts.

- **Credentials:** the API's IAM role is allowed only `s3:PutObject`, `s3:GetObject` and `s3:DeleteObject` on this bucket.
- **Development:** an S3-compatible local server in docker-compose (e.g. MinIO or LocalStack, chosen at implementation), so no AWS account is needed.

### 8.2 Uploading (presigned POST, browser → S3 directly)

```
editor: paste / drag / pick image
  1. browser resizes it to at most 2000 px wide and converts it to WebP (keeps files small, gives width/height)
  2. POST /api/admin/media/uploads { kind, contentType, sizeBytes, width, height } ─▶ API
       validates, creates Media(PENDING), returns a presigned POST (expires in 5 min) whose policy pins
       the exact key, Content-Type and a content-length-range, so the browser can't upload anything else
  3. browser uploads the file straight to S3 (the API never handles the bytes)
  4. POST /api/admin/media/:id/complete ─▶ API checks the object exists with the right size and type ─▶ READY
  5. the editor inserts ![alt text](/media/images/2026/12/<uuid>.webp) and asks for alt text
```

- The bucket's CORS allows `POST` only from `https://ritviksaran.dev` (and localhost in development).
- A daily job deletes `PENDING` uploads older than 24 hours.

### 8.3 Covers and the media library

- Projects and posts have an optional **cover image**, used on cards, at the top of the page, in link previews (S2) and in emails.
- `/admin/media` shows thumbnails, alt text (editable), size and date, with **Copy link** and **Delete**.
- Deleting an image that is still a cover asks for confirmation. Images referenced inside Markdown aren't tracked in v1, so the dialog warns about that.

### 8.4 Serving images (presigned GET via stable URLs)

Content never stores presigned URLs, because they expire. It stores a **stable path**:

```
<img src="/media/images/2026/12/<uuid>.webp">
   │  (website rewrites /media/* to the API)
   ▼
GET /api/media/images/2026/12/<uuid>.webp
   → checks the Media row exists and is READY
   → 302 redirect to a presigned S3 GET URL valid for 1 hour
     (Cache-Control: public, max-age=600, so browsers reuse the redirect for 10 minutes)
```

- Cached pages and emails keep working forever, while every actual download uses a fresh, short-lived presigned URL.
- Images render as `<img loading="lazy" decoding="async" width height>`. The stored dimensions prevent the layout from jumping while images load.

### 8.5 Resume (D9)

- `/admin/settings` → **Upload new resume** (PDF, same presigned flow). The newest `READY` resume is the current one; older ones stay listed and can be deleted.
- `/resume` → 302 to a presigned URL with `Content-Disposition: inline; filename="Ritvik-Saran-S-Resume.pdf"`. It opens in the browser's PDF viewer, and saving uses that filename.
- The header shows a **Resume** button whenever a resume exists.

### 8.6 Later

A CDN (CloudFront with origin access control) and server-side image variants. Not needed at this traffic; the stable `/media/*` URLs mean they can be added later without touching any content.

## 9. Reading experience and formatting

### 9.1 Blog formatting standard (applies to posts and project case studies)

| Element                                     | Rendering                                                                                                                                                         |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Body text                                   | ~18 px, comfortable line height, ~70-character line length                                                                                                        |
| Headings (H2–H4)                            | Clear hierarchy; each has a `#` anchor link on hover for sharing a section                                                                                        |
| Code blocks (S1)                            | **Syntax highlighting** with Shiki at render time on the server (no client JavaScript), light/dark themes, a language label, a **Copy** button, horizontal scroll |
| Inline code                                 | Subtle background, monospace                                                                                                                                      |
| Images                                      | Full content width, rounded corners, lazy-loaded; the Markdown title becomes a caption (`<figure>`/`<figcaption>`)                                                |
| Callouts                                    | GitHub-style `> [!NOTE]`, `[!TIP]`, `[!WARNING]`, `[!IMPORTANT]` boxes with icons                                                                                 |
| Tables                                      | Zebra rows; horizontally scrollable on phones                                                                                                                     |
| Links                                       | Accent-coloured; external links open in a new tab with a ↗ marker                                                                                                 |
| Lists, task lists, footnotes, quotes, rules | GitHub-Flavoured Markdown                                                                                                                                         |
| Raw HTML                                    | Still **disabled** (security)                                                                                                                                     |

### 9.2 Table of contents and progress (S8)

- Built from H2/H3 headings; shown when a post or case study has 3 or more.
- On wide screens (≥ 1280 px): a sticky "On this page" sidebar that highlights the current section.
- On smaller screens: a collapsible "On this page" box under the title.
- A thin accent **reading progress bar** at the top of post pages.

### 9.3 AI summary

- **The text** is generated with an AI tool from the content, reviewed by you, and saved in the editor (D14). A **Generate** button can come later.
- **On the page:** a pill button **✨ AI summary**, shown only if a summary is saved. Clicking fetches `GET /api/{projects,posts}/:slug/ai-summary` (through the site's origin); the text isn't in the initial HTML.
- **Animation (CSS only):**

  | Step     | Duration        | What the visitor sees                                                                                   |
  | -------- | --------------- | ------------------------------------------------------------------------------------------------------- |
  | Thinking | at least 700 ms | A pulsing sparkle, "Generating summary…", and skeleton lines with a moving shimmer in the accent colour |
  | Reveal   | ~1–1.5 s        | Words fade in one after another; bullets appear in sequence                                             |
  | Done     |                 | The full text, the label "AI summary · may not capture every detail", and a collapse control            |

- **Reduced motion** (from the visitor's system settings): no shimmer or word reveal; the text simply appears.
- **Accessibility:** the button has `aria-expanded`, and the panel is `aria-live="polite"`.
- **Failure:** "Couldn't load the summary · Try again".
- The summary isn't included in emails.

### 9.4 Link-preview images (S2)

- Every post, project and tech page gets a generated 1200×630 preview image (Next.js `opengraph-image` with `ImageResponse`). It shows the title, the TL;DR or summary (trimmed), technology chips, "Ritvik Saran S · ritviksaran.dev", and the accent styling. If the item has a cover image, that's used instead.
- Static pages share one default branded image.
- Twitter/X card tags are added alongside the Open Graph tags.

### 9.5 RSS (S6)

`/rss.xml`: the 20 latest live posts with title, link, excerpt, date and categories. It's linked in `<head>` (so feed readers detect it) and in the footer, and refreshed with the same cache tags as posts.

### 9.6 Copy for Medium / Hashnode (S7)

An editor button copies the post as Markdown ready for cross-posting:

- image paths rewritten to absolute `https://ritviksaran.dev/media/…` URLs
- a final line: "_Originally published at ritviksaran.dev/blog/…_"

The editor also shows quick links to Medium's **Import a story** (which sets the canonical link automatically) and to Hashnode's editor, with a reminder to set its canonical URL. Afterwards you paste the Medium/Hashnode URLs into the post's cross-post fields.

## 10. API contract

All routes are under `/api`. Bodies are JSON, validated by schemas in `packages/shared`.

### 10.1 Public (no auth; live content only)

| Method | Route                                                   | Notes                                                                                                                              |
| ------ | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/projects`                                             | `type`, `tech` (category slugs, comma-separated, match **all**), `q` (title search, case-insensitive), `featured`, `page`, `limit` |
| GET    | `/projects/counts`                                      | Live projects per type, for the All / Professional / Personal tabs                                                                 |
| GET    | `/projects/:slug`                                       | Adds `categories`, `highlights`, `coverImage`, `hasAiSummary`, and `series` (live posts in part order)                             |
| GET    | `/posts`                                                | `tech`, `q`, `project` (slug), `page`, `limit`                                                                                     |
| GET    | `/posts/:slug`                                          | Adds `project`, `coverImage`, `hasAiSummary`, and `series: { part, total, previous, next }`                                        |
| GET    | `/projects/:slug/ai-summary`, `/posts/:slug/ai-summary` | `{ summary, updatedAt }`; 404 if not live or no summary                                                                            |
| GET    | `/categories`, `/categories/:slug`                      | With counts of live items; empty categories hidden                                                                                 |
| GET    | `/redirects/:entity/:slug`                              | The new slug for an old one, or 404                                                                                                |
| GET    | `/media/*key`                                           | 302 to a presigned GET (8.4)                                                                                                       |
| GET    | `/resume`                                               | 302 to the current resume's presigned URL; 404 if none                                                                             |
| GET    | `/preview/:entity/:id?token=`                           | The draft/scheduled item if the token is valid; otherwise 404                                                                      |
| POST   | `/newsletter/subscribe`                                 | `{ email, website }` (`website` = honeypot) → always **202**                                                                       |
| POST   | `/newsletter/confirm`                                   | `{ token }` → 200, or 400 "expired or already used"                                                                                |
| POST   | `/newsletter/unsubscribe`                               | `{ token }`, or the form-encoded one-click POST → 200                                                                              |
| GET    | `/health`                                               |                                                                                                                                    |

### 10.2 Authentication

| Method       | Route                              | Purpose                                                         |
| ------------ | ---------------------------------- | --------------------------------------------------------------- |
| GET          | `/auth/google`                     | Redirects to Google with `state`, `nonce` and a PKCE challenge  |
| GET          | `/auth/google/callback`            | Verifies the response, creates a session, redirects to `/admin` |
| POST         | `/auth/login`                      | `{ username, password }` → session, plus a sign-in alert email  |
| POST         | `/auth/logout`, `/auth/logout-all` | End this session, or all sessions                               |
| GET          | `/auth/me`                         | `{ username, email, googleLinked }` or 401                      |
| GET / DELETE | `/auth/sessions[/:id]`             | List and revoke sessions                                        |
| POST         | `/auth/password`                   | `{ currentPassword, newPassword }`; ends all other sessions     |

### 10.3 Admin (valid session required; all states visible)

| Method                | Route                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| GET / POST            | `/admin/projects` (`state=draft\|scheduled\|live`), `/admin/posts`                                    |
| GET / PATCH / DELETE  | `/admin/projects/:id`, `/admin/posts/:id` (deleting a project returns the posts deleted with it)      |
| POST                  | `/admin/{projects,posts}/:id/visibility` `{ action: draft \| publish \| schedule, publishAt? }` (6.2) |
| POST                  | `/admin/{projects,posts}/:id/test-email`                                                              |
| POST                  | `/admin/{projects,posts}/:id/preview-link` → `{ url }`; `…/preview-link/revoke`                       |
| POST / PATCH / DELETE | `/admin/categories[/:id]`; POST `/admin/categories/:id/merge` `{ intoId }`                            |
| POST                  | `/admin/media/uploads` → presigned POST; `/admin/media/:id/complete`                                  |
| GET / PATCH / DELETE  | `/admin/media[/:id]` (PATCH edits alt text)                                                           |
| GET / DELETE          | `/admin/subscribers[/:id]`; GET `/admin/subscribers/export` (CSV)                                     |
| GET                   | `/admin/emails?status&page`, `/admin/audit-log?page`                                                  |

Admin endpoints live in **separate controllers** from public ones, so draft or scheduled content can't leak through a forgotten `if`.

### 10.4 Errors

| Status | When                                                                                         |
| ------ | -------------------------------------------------------------------------------------------- |
| 400    | Validation failed (one message per field), or an expired/used token                          |
| 401    | No session, session expired, or wrong credentials (always the generic "Invalid credentials") |
| 403    | Origin or content-type check failed                                                          |
| 404    | Not found, including drafts and scheduled items requested publicly                           |
| 409    | Duplicate slug or series part; category in use                                               |
| 413    | Upload larger than allowed                                                                   |
| 415    | Upload type not allowed                                                                      |
| 423    | Account temporarily locked                                                                   |
| 429    | Rate limit exceeded (`Retry-After` header)                                                   |

## 11. Authentication and security

### 11.1 Account

- One admin, created by `npm run admin:create -w api`. It asks for:
  - a username
  - a password (backup login)
  - your Google email
  - an alert email
- **There is no sign-up endpoint.**

### 11.2 Google sign-in (primary, one click)

- **The flow:** **Sign in with Google** → Google (usually no prompt if you're already signed in to Google in that browser) → back in the admin.
- **Security:**
  - OpenID Connect authorization-code flow with **PKCE**, `state` (CSRF) and `nonce` (replay)
  - the ID token's signature, issuer, audience and expiry are verified
- **Who is accepted:**
  - **First sign-in:** the token's email must equal the configured Google email and have `email_verified = true`. Google's permanent account id (`sub`) is then stored.
  - **After that:** only that `sub` is accepted. Changing the email on the Google account doesn't break it, and nobody else can claim it.
- **Recommendation:** keep 2-Step Verification on for your Google account. It becomes the real second factor.
- **Needs** an OAuth client from Google Cloud Console (D2); the README will have step-by-step instructions. Until it exists, the login page shows the password form only.

### 11.3 Username + password (backup)

- **argon2id** hashing.
- Password: **at least 16 characters** (stronger, to make up for having no code), at most 128, not containing the username.
- **Generic errors** and a constant-cost failure path, so it doesn't reveal whether a username exists.
- **Lockout:** 5 failed attempts within 15 minutes lock the account for 15 minutes (423).
- **Every successful password sign-in emails you** (`signin-alert`) with the time, approximate location and browser, so misuse is noticed immediately. This needs the email service (Phase 6); until then the event is in the audit log.

### 11.4 Sessions

| Property         | Value                                                                         |
| ---------------- | ----------------------------------------------------------------------------- |
| Token            | 32 random bytes; only its SHA-256 hash is stored                              |
| Cookie           | `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain` |
| Idle timeout     | **7 days** (sliding, refreshed at most once a minute)                         |
| Absolute timeout | **30 days**, then sign in again                                               |
| Rotation         | New token at every sign-in                                                    |
| Revocation       | Sign out, sign out everywhere; a password change ends other sessions          |

Tokens are never put in `localStorage` or readable by JavaScript.

### 11.5 Request forgery and one origin

- Cookies are `SameSite=Lax`.
- Non-GET API requests must be `Content-Type: application/json`, and a present `Origin` must match `SITE_ORIGIN`.
- **Exceptions:**
  - the one-click unsubscribe (its token is the authorization)
  - S3 uploads, which go to S3 directly and are restricted by the presigned policy
- Admin writes go through Next.js **Server Actions**, which check the origin themselves.
- **Next.js rewrites** `/api/auth/*`, `/api/newsletter/*`, `/api/*/:slug/ai-summary`, `/media/*`, `/resume` and `/preview/*` to the API. The browser only talks to `ritviksaran.dev`, and the cookie is first-party.
- `/internal/revalidate` requires `INTERNAL_SECRET` (shared by the website and the API). The website also sends it on its own server-side API requests, which are exempt from per-IP rate limits: they all come from one IP.

### 11.6 Rate limits (per IP, `@nestjs/throttler`)

| Scope                                 | Limit                                                |
| ------------------------------------- | ---------------------------------------------------- |
| `/auth/login`                         | 5 per minute (+ account lockout)                     |
| Other `/auth/*`                       | 20 per minute                                        |
| `/newsletter/subscribe`               | 5 per hour (+ 1 confirmation per address per 10 min) |
| `/newsletter/confirm`, `/unsubscribe` | 20 per minute                                        |
| `/admin/*` (incl. uploads)            | 120 per minute                                       |
| Public reads, `/media/*`              | 300 per minute                                       |

The website's own server requests (header `x-internal-secret` = `INTERNAL_SECRET`) are exempt: every visitor's page render comes from the website's one IP.

### 11.7 Headers and content safety

- **API:** helmet.
- **Web:** Content-Security-Policy (static, so pages stay cached; images from self, the S3 bucket and any https host, since posts may embed them; uploads only to the bucket), `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS (`.dev` is HTTPS-only anyway).
- Markdown renders with raw HTML disabled, and email templates escape all content.
- No SVG uploads.
- Admin and preview pages are never cached (`Cache-Control: no-store`).

### 11.8 Audit log

Time, IP and user agent for:

- **Sign-in:** `LOGIN_SUCCESS` (with method), `LOGIN_FAILURE`, `ACCOUNT_LOCKED`, `LOGOUT`, `LOGOUT_ALL`, `PASSWORD_CHANGED`, `GOOGLE_LINKED`, `SESSION_REVOKED`
- **Content:** `CREATE`, `UPDATE`, `DELETE`, `PUBLISH`, `SCHEDULE`, `UNPUBLISH`, `LAUNCHED` (by the system), `PREVIEW_LINK_CREATED`, `PREVIEW_LINKS_REVOKED`
- **Files and subscribers:** `MEDIA_UPLOADED`, `MEDIA_DELETED`, `RESUME_REPLACED`, `SUBSCRIBER_DELETED`, `SUBSCRIBERS_EXPORTED`

### 11.9 Configuration (validated at startup)

| Variable                                                                           | Purpose                                                    |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `SITE_ORIGIN`                                                                      | `https://ritviksaran.dev` (origin checks, links in emails) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`                  | Google sign-in; if missing, the button is hidden           |
| `EMAIL_PROVIDER` (`smtp`\|`ses`), `EMAIL_FROM`, `EMAIL_REPLY_TO`, `SMTP_URL` (dev) | Email                                                      |
| `AWS_REGION`, `S3_BUCKET`, `S3_ENDPOINT` (dev only)                                | SES and S3; production credentials come from the IAM role  |
| `NEWSLETTER_TOKEN_SECRET`, `PREVIEW_TOKEN_SECRET`                                  | Sign unsubscribe and preview tokens                        |
| `WEB_INTERNAL_URL`, `INTERNAL_SECRET`                                              | Launch processor → website cache refresh; website → API    |
| `DEFAULT_TIMEZONE`                                                                 | Scheduling fallback, default `Asia/Kolkata`                |

`ADMIN_API_KEY` is **removed**.

### 11.10 Threat summary

| Threat                             | Defence                                                                           |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| Account takeover via Google        | Only the stored `sub`; Google's own 2-Step Verification                           |
| Password guessing                  | argon2id, 16+ characters, rate limit, lockout                                     |
| Password misuse going unnoticed    | Alert email on every password sign-in; sessions list; audit log                   |
| Stolen session cookie              | `HttpOnly`/`Secure`/`__Host-` cookie, revocation, absolute expiry                 |
| CSRF                               | `SameSite`, JSON-only + origin check, Server Action origin check, OAuth `state`   |
| Malicious uploads                  | Server-generated keys, presigned policy pinning type/size, no SVG, private bucket |
| Leaked image URLs                  | Presigned URLs expire after 1 hour; the bucket is never public                    |
| Enumeration                        | Generic errors; identical subscribe responses                                     |
| Signing up others / email bombing  | Double opt-in, per-IP and per-address limits, honeypot                            |
| Forged unsubscribe / preview links | HMAC-signed tokens; preview links expire and can be revoked                       |
| Stored XSS                         | Raw HTML disabled in Markdown, escaped emails, CSP                                |
| Draft/scheduled leakage            | Separate controllers, one "live" query helper, tests                              |
| Duplicate announcements            | Conditional `launchedAt` claim + `dedupeKey`                                      |

## 12. Website changes

### 12.1 Static content

`apps/web/src/content/site.ts` is a typed object with:

- name, headline, short and long bio
- experience and education
- skills
- contact: email, LinkedIn, GitHub
- **availability banner** (S3): `{ open: true, text: "Open to backend & full-stack roles" }`

Home, About, Contact, the header and the footer import it. To change them, edit the file and commit.

### 12.2 Contact page

- **Email:** a `mailto:` link to the contact email in `site.ts` opens the visitor's mail app. That's `hello@ritviksaran.dev` once forwarding is set up, and your Gmail until then. A **Copy** button sits next to it for people without a mail app set up.
- **LinkedIn and GitHub.**
- No phone number (D3).

### 12.3 Projects list

- Tabs: **All / Professional / Personal**, with counts.
- Technology chips grouped by category group; selecting several narrows the results (AND).
- Search by title as you type (debounced 300 ms), updating the URL without a full reload.
- Cards show the cover image, title, type badge, company, summary and technologies.
- Results count, "clear filters", and an empty state.

### 12.4 How projects and posts relate

- **A post is just a post.** It has its own page at `/blog/[slug]` and appears in the Blog list.
- **A project can include posts:** a series. The project page shows the project's own content, then its series underneath. Opening one goes to that post's normal page, which shows "Part 2 of 4", previous/next links and a link back to the project.
- **Deleting a project deletes its series posts too** (D6). The confirmation dialog lists them by title.

```
/projects/ai-driven-legacy-modernization
┌──────────────────────────────────────────────┐
│ AI-driven Legacy Modernization  [Professional]│
│ Key results · ✨ AI summary · technologies    │
│ Case study (the project's own content)       │
│ Series: Writing about this project           │
│   1. Planning the cutover        ───────────────▶ /blog/planning-the-cutover
│   2. The sync layer              ───────────────▶ /blog/the-sync-layer
└──────────────────────────────────────────────┘
```

### 12.5 Project page (recruiter-first order)

1. Cover image; title, Professional/Personal badge, company, role, timeline
2. **Key results** (`highlights`)
3. **✨ AI summary** (if saved)
4. Technologies (chips linking to `/tech/[slug]`); live and source links
5. Case study, with a table of contents when long
6. **Series:** "Writing about this project"

### 12.6 Post page

1. Reading progress bar; cover image; date · reading time; title; technologies
2. **Series box** if the post is in a series
3. **TL;DR**, then the **✨ AI summary** button
4. Table of contents; the article (Section 9.1 formatting)
5. Cross-post links ("Also on Medium · Hashnode"); previous/next in the series
6. Newsletter signup: _"Enjoyed this? Get the next one in your inbox."_

### 12.7 Technology pages `/tech/[slug]`

The name and group, then "Projects using it" and "Posts about it". Prerendered for every category in use and included in the sitemap.

### 12.8 Newsletter UI

- **Signup** at the end of each post, on the home page, and in the footer.
- **Form states:** idle, sending, "Check your inbox ✉️", and an error. It works without JavaScript.
- **Confirm and unsubscribe pages:** friendly copy, one clear button, and help if the link has expired.

### 12.9 Header and footer

- **Header:** navigation (Projects · Blog · About · Contact) and a **Resume** button (when a resume exists).
- **Footer:** compact signup, RSS, social links.

### 12.10 Admin UI

- **Layout:** a sidebar (Dashboard, Projects, Posts, Categories, Media, Subscribers, Settings, Security) and the signed-in user with a sign-out button.
- **Dashboard:**
  - **Up next:** scheduled items with go-live times in your timezone
  - **Drafts**
  - recently live items
  - subscriber count
  - failed emails
- **Editor:**
  - fields; a Markdown editor with a **toolbar** (headings, bold, italic, link, list, quote, callout, code block, image) and live preview using the public renderer
  - images by **paste, drag-and-drop or picker** (Section 8.2), with an alt-text prompt; a cover image picker
  - slug generated from the title (changing a live slug asks for confirmation, D5)
  - category multi-select that can create categories; project + part number for posts; key results; AI summary with a counter and an animation preview
  - status badge and actions: **Save draft**, **Publish now**, **Schedule…**, **Cancel schedule**, **Unpublish**, **Delete**, **View on site**, **Share preview / Revoke previews**, **Send test email**, **Copy for Medium/Hashnode**
  - an "Email subscribers when this goes live" checkbox, locked once launched
- **Autosave (S4):**
  - every change is saved to the browser (`localStorage`) within about 5 seconds
  - reopening the editor offers "Restore unsaved changes from 10:42?"
  - the copy is cleared after a successful save
  - server saves stay explicit, so a live post never changes without you pressing Save
  - a warning appears before leaving with unsaved changes
- **Saving:** Server Action → validate with the shared schema → call the admin API (forwarding the session) → `updateTag(...)`.
- **Route protection:** `/admin/*` checks `/api/auth/me` on the server and redirects to the login page if signed out. The API enforces sessions independently.

## 13. Non-functional requirements

| Area            | Requirement                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Performance     | Public pages are cached; images are lazy-loaded with fixed dimensions; code highlighting runs on the server (no client JavaScript); email and uploads never block requests                              |
| Reliability     | Scheduled items go live within ~1 minute; emails are retried and never duplicated; nothing is lost on restart (outbox)                                                                                  |
| Accessibility   | Keyboard-usable controls with visible focus; labels; WCAG AA contrast; alt text required for images; reduced-motion respected; screen-reader announcements for the AI summary                           |
| SEO             | Canonical URLs; Open Graph and Twitter images; sitemap; RSS; 308 redirects for changed slugs and old tag URLs; `noindex` for admin, preview and newsletter pages                                        |
| Privacy         | Subscribers: email + consent only; no tracking pixels; one-click unsubscribe                                                                                                                            |
| Maintainability | Existing layering (CLAUDE.md). New modules: `categories`, `auth`, `users`, `audit`, `publishing`, `newsletter`, `email`, `media`, `preview`, and admin controllers                                      |
| Testing         | Unit tests for rules (states, launch claim, series, slug redirect, lockout, tokens, retry backoff, upload validation); e2e tests for all 🔒 and newsletter ACs (Mailpit API) and media flows (local S3) |

## 14. Acceptance criteria

**Content and data**

- [x] AC1. Existing projects and posts survive the migration with their dates; old technologies and tags become categories.
- [x] AC2. 🔒 A draft or scheduled item is never returned publicly: by slug, list, series, tech page, AI summary, RSS or sitemap.
- [x] AC3. Two posts can't share a part number in one project (409).
- [x] AC4. Deleting a project deletes its series posts; the confirmation lists them first.
- [x] AC5. A category in use can't be deleted; merging moves all its links.
- [x] AC6. After a live item's slug changes, the old URL redirects (308) to the new one.

**Public site**

- [x] AC7. `/projects?type=professional&tech=kafka` shows only matching live projects, and the URL reproduces the view when shared.
- [x] AC8. Searching on Projects narrows the list without a full page reload.
- [x] AC9. A project page lists its series in part order; a post page shows "Part N of M" with working previous/next links.
- [x] AC10. `/tech/nestjs` lists every live project and post using NestJS.
- [x] AC11. The Contact page has no phone number; the email link opens the mail app; Copy works.
- [x] AC12. Home, About and Contact don't call the API for their text.

**Reading experience**

- [x] AC13. Code blocks are syntax-highlighted in both themes and have a working Copy button, with no highlighting JavaScript sent to the browser.
- [x] AC14. Posts with 3 or more headings show a table of contents that tracks the current section; the progress bar follows the scroll.
- [ ] AC15. Sharing a post link on LinkedIn shows its generated preview image and title. _(Check after deploy: LinkedIn needs the public site.)_
- [x] AC16. `/rss.xml` validates and lists the latest live posts only.
- [x] AC17. The AI summary button appears only when a summary exists, the text isn't in the initial HTML, and the thinking state lasts at least 700 ms (instant with reduced motion).

**Media and resume**

- [x] AC18. 🔒 Upload URLs only accept the declared type and size, expire after 5 minutes, and can't write any other key.
- [x] AC19. 🔒 The bucket is private: a direct S3 URL without a signature is refused; `/media/…` redirects to a URL that stops working after 1 hour.
- [x] AC20. An image pasted into the editor ends up in S3 (WebP, at most 2000 px wide) and in the post as `/media/…` with alt text.
- [x] AC21. Uploading a new resume makes `/resume` serve it immediately, under the filename `Ritvik-Saran-S-Resume.pdf`.
- [x] AC22. SVG and files over the size limits are rejected (415/413).

**Admin and security**

- [x] AC23. 🔒 Every `/api/admin/*` route returns 401 without a valid session.
- [ ] AC24. 🔒 Google sign-in succeeds for the linked account only; any other Google account is refused. _(Check after deploy: needs the Google OAuth client.)_
- [x] AC25. 🔒 A wrong password and an unknown username give the same 401; the 6th failure within 15 minutes gives 423.
- [x] AC26. A successful password sign-in sends an alert email to the owner.
- [ ] AC27. 🔒 The session cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, and stops working after sign-out, 7 days idle, or 30 days. _(Check after deploy: `Secure` needs https.)_
- [x] AC28. 🔒 A cross-origin POST with the session cookie is rejected (403).
- [x] AC29. Saving in the admin makes the change visible on the next public page load.
- [x] AC30. Every sign-in, content change, launch and upload appears in the audit log.
- [x] AC31. `ADMIN_API_KEY` and the profile endpoints no longer exist.
- [x] AC32. Autosave restores unsaved edits after the browser tab is closed and reopened.
- [x] AC33. 🔒 A preview link shows the draft; after 7 days or after **Revoke**, it returns 404.

**Scheduling**

- [x] AC34. An item scheduled for time T isn't visible before T and is visible within 2 minutes after T with nobody signed in.
- [x] AC35. The schedule picker shows the browser's timezone (IST if unavailable), and the stored value is the equivalent UTC time.
- [x] AC36. Schedule, reschedule, cancel and unpublish work the same for projects and posts.

**Newsletter**

- [x] AC37. Subscribing sends a confirmation; no newsletters arrive until confirmed; the link expires after 48 hours and works once.
- [x] AC38. 🔒 The subscribe response is identical for new, pending, active and unsubscribed addresses.
- [x] AC39. A new post or project going live sends exactly one email per active subscriber; edits and republishing send nothing.
- [x] AC40. Scheduled items are announced when they go live, not when scheduled.
- [x] AC41. Every newsletter email has HTML + text parts, an unsubscribe link and one-click headers; the one-click POST works.
- [x] AC42. Pending and unsubscribed addresses receive nothing; with "Email subscribers" unchecked, nothing is sent.
- [x] AC43. Failed sends are retried with backoff up to 5 times; nothing is delivered twice for the same `dedupeKey`.
- [x] AC44. 🔒 Subscribe rate limits apply; a filled honeypot gets a fake success with no email.
- [x] AC45. Content that was live before the migration is never announced.

## 15. Rollout plan

Each phase ends with lint, unit tests, e2e and a build passing, plus Conventional Commits. `docs/architecture.md` is updated in the same phase.

| Phase                                   | Scope                                                                                                                                                                                                                                                                  | Done when                        |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| **1. Data model & publishing**          | Categories; project type/company/highlights; AI summary fields; states for both entities; series with cascade delete; SlugRedirect; launch fields; migration (5.3); shared schemas; public API filters and AI-summary endpoints                                        | AC1–AC6, AC34 (visibility)       |
| **2. Static pages**                     | `content/site.ts`; Home/About read it; `/contact` (email only); availability banner; profile module and tables removed                                                                                                                                                 | AC11, AC12                       |
| **3. Public site & reading experience** | Project tabs, filters and search; project and post page layout; series UI; `/tech/[slug]`; blog filters; tag redirects; AI summary UI; formatting standard + Shiki (S1); TOC + progress (S8); OG images (S2); RSS (S6); sitemap                                        | AC7–AC10, AC13–AC17              |
| **4. Authentication**                   | User, Session, AuditLog; Google OIDC; password backup with argon2id and lockout; guards; rate limits; headers; `admin:create`; API key removed                                                                                                                         | AC23–AC25, AC27, AC28, AC31      |
| **5. Admin UI, media & scheduling**     | Login, dashboard, editors (toolbar, preview, autosave S4); categories; S3 media with presigned upload/download + local S3; resume upload and `/resume` (S3); preview links (S5); Copy for Medium/Hashnode (S7); scheduling + launch processor + `/internal/revalidate` | AC18–AC22, AC29, AC30, AC32–AC36 |
| **6. Newsletter & email**               | Subscriber, EmailOutbox; `EmailSender` (SMTP/Mailpit, SES); React Email templates; signup UI; confirm/unsubscribe pages; announcements; test email; sign-in alert; admin subscribers page                                                                              | AC26, AC37–AC45                  |
| **7. Hardening & docs**                 | CSP, `robots.txt`, accessibility pass, README (Google, SES, S3 setup), architecture update                                                                                                                                                                             | All ACs ticked                   |

## 16. Decisions

| ID  | Question                                 | Answer                                                                                                  |
| --- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| D1  | Authenticator code for password sign-in? | ✅ **No.** Google is the one-click primary; password is a backup with an alert email and 16+ characters |
| D2  | Google OAuth client                      | ⏳ You create it (README steps). Until then, password sign-in only                                      |
| D3  | Phone and WhatsApp on Contact?           | ✅ **No.** Email (opens the mail app), LinkedIn, GitHub                                                 |
| D4  | Image uploads?                           | ✅ **Yes, S3**, private bucket, presigned upload and presigned download via stable `/media/*` URLs      |
| D5  | Redirect old URLs when a slug changes?   | ✅ Yes                                                                                                  |
| D6  | Deleting a project with series posts?    | ✅ **Delete the posts too**, after a confirmation that lists them                                       |
| D7  | Replace post tags with categories?       | ✅ Yes (assumed from the recommendation; say if not)                                                    |
| D8  | Key results (`highlights`) on projects?  | ✅ Yes (assumed from the recommendation; say if not)                                                    |
| D9  | Resume                                   | ✅ PDF uploaded and replaced from `/admin/settings`, served at `/resume`                                |
| D10 | Email provider                           | ✅ Amazon SES                                                                                           |
| D11 | Announcement email content               | ✅ Title, TL;DR, **Read the post** button                                                               |
| D12 | Domain / sender                          | ✅ `ritviksaran.dev`; `newsletter@`, Reply-To `hello@`                                                  |
| D13 | Scheduling timezone                      | ✅ Browser's timezone, falling back to IST; stored in UTC                                               |
| D14 | AI summary source                        | ✅ Generated with an AI tool, reviewed, pasted in; a Generate button later                              |
| S   | Suggestions                              | ✅ S1–S8 in scope; S9 (backups) with deployment; S10–S11 later                                          |

## 17. Out of scope / later

- AI summary **Generate** button (Amazon Bedrock)
- CDN and image variants
- Bounce and complaint webhooks
- Manual campaigns and digests
- Passkeys or authenticator codes
- Private view counts (S10)
- Site search (S11)
- Daily backups (S9, with deployment)
- Deployment
