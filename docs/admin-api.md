# Admin API contract

How to create and manage projects, posts and technologies with HTTP calls instead of the admin page. Everything the admin page does goes through these endpoints.

The source of truth is the Zod schemas in [`packages/shared/src`](../packages/shared/src). This document follows them; if the two ever differ, the schemas win. All endpoints are listed in [architecture.md](architecture.md#43-endpoints).

**Base URL:** `https://ritviksarans.me/api` (locally `http://localhost:4000/api`).

---

## 1. Rules for every request

| Rule             | Detail                                                                                                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in          | Every `/admin/*` route needs an API token (`Authorization: Bearer <token>`, from `POST /auth/token`) or the session cookie from `POST /auth/login`. Without either: `401`. |
| Body format      | JSON only, with `Content-Type: application/json`. Anything else: `415`.                                                                                                    |
| Origin           | If you send an `Origin` header, it must be `https://ritviksarans.me`; otherwise `403`. Scripts and `curl` normally send none, which is fine.                               |
| Dates            | ISO 8601 in UTC, e.g. `2026-12-30T04:30:00Z`.                                                                                                                              |
| Clearing a field | Send `null` (or `""` for optional text and URLs).                                                                                                                          |
| Rate limits      | Sign-in: 5 per minute per IP (plus a lockout after repeated failures). Admin routes: 120 per minute.                                                                       |
| Audit            | Every successful change is recorded in the audit log (`GET /admin/audit-log`).                                                                                             |

### Get an API token (for scripts and tools)

`POST /auth/token`

```json
{ "username": "YOUR-USERNAME", "password": "…", "expiresInDays": 90 }
```

- `200`:

  ```json
  { "token": "k3J9…", "tokenType": "Bearer", "expiresAt": "2027-03-26T10:00:00.000Z" }
  ```

- Send it on every call: `Authorization: Bearer k3J9…`.
- `expiresInDays`: 1–365, default 90. There is no idle timeout; the token works until it expires or is revoked.
- The token is shown once; only its hash is stored. Treat it like a password and keep it out of git.
- The same checks as sign-in: `401` for a wrong username or password, `423` when locked, 5 requests a minute, and a sign-in alert email.
- It appears under **Security** in the admin as "API token", where you can revoke it. `POST /auth/logout` with the token also revokes it. Changing your password or "sign out everywhere" revokes every token.

### Sign in (browser session)

`POST /auth/login`

```json
{ "username": "YOUR-USERNAME", "password": "…" }
```

- `200`: sets the session cookie. Save it (`curl -c cookies.txt`) and send it on every later call (`curl -b cookies.txt`).
- `401`: wrong username or password (the same answer for both). `423`: locked for 15 minutes after repeated failures.
- The session lasts up to 30 days, or 7 days without use. Each password sign-in emails you a sign-in alert.
- Keep the cookie file private: it works like a password. `POST /auth/logout` ends the session.
- Change the password: `POST /auth/password` with `{ "currentPassword": "…", "newPassword": "…" }` (16+ characters, not containing the username).

### Errors

Every error has the same shape:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["slug: must be lowercase words separated by dashes"]
}
```

| Status        | Meaning                                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `400`         | Invalid input: `message` is a list, one entry per problem, in the form `field: problem`. Also a broken publishing rule (then `message` is one sentence, e.g. scheduling an item that is already live). |
| `401`         | Not signed in, or the session expired.                                                                                                                                                                 |
| `403`         | Wrong `Origin`.                                                                                                                                                                                        |
| `404`         | No item with that id.                                                                                                                                                                                  |
| `409`         | Conflict: the slug is taken, a part number is used in that series, or a technology is still in use.                                                                                                    |
| `413` / `415` | Upload too large / file type not allowed (or the body isn't JSON).                                                                                                                                     |
| `429`         | Too many requests; wait and retry.                                                                                                                                                                     |

---

## 2. Technologies (categories)

Projects and posts refer to technologies by numeric id. Look the ids up first.

| Method   | Path                          | Body                        | Returns                                          |
| -------- | ----------------------------- | --------------------------- | ------------------------------------------------ |
| `GET`    | `/admin/categories`           |                             | `AdminCategory[]`                                |
| `POST`   | `/admin/categories`           | `CreateCategory`            | `201` `AdminCategory`                            |
| `PATCH`  | `/admin/categories/:id`       | any `CreateCategory` fields | `AdminCategory`                                  |
| `DELETE` | `/admin/categories/:id`       |                             | `204`; `409` if in use                           |
| `POST`   | `/admin/categories/:id/merge` | `{ "intoId": 7 }`           | moves every link to `intoId`, then deletes `:id` |

**CreateCategory**

| Field   | Type   | Required | Rules                                                                                          |
| ------- | ------ | -------- | ---------------------------------------------------------------------------------------------- |
| `name`  | string | yes      | 1–60 characters, unique                                                                        |
| `slug`  | string | no       | Made from the name when left out (`Next.js` → `nextjs`, `.NET` → `dotnet`)                     |
| `group` | enum   | no       | `LANGUAGE`, `FRONTEND`, `BACKEND`, `DATA`, `CLOUD`, `AI`, `TOOLING`, `OTHER` (default `OTHER`) |

**AdminCategory:** `{ id, slug, name, group, projectCount, postCount }`. The counts include drafts.

---

## 3. Posts

| Method   | Path               | Body                                                                       | Returns                                |
| -------- | ------------------ | -------------------------------------------------------------------------- | -------------------------------------- |
| `GET`    | `/admin/posts`     | query: `page`, `limit` (max 50), `state` (`draft`/`scheduled`/`live`), `q` | `Paginated<AdminPostSummary>`          |
| `GET`    | `/admin/posts/:id` |                                                                            | `AdminPost`                            |
| `POST`   | `/admin/posts`     | `CreatePost`                                                               | `201` `AdminPost` (always a **draft**) |
| `PATCH`  | `/admin/posts/:id` | any `CreatePost` fields                                                    | `AdminPost`                            |
| `DELETE` | `/admin/posts/:id` |                                                                            | `204`                                  |

**CreatePost**

| Field                      | Type           | Required | Rules                                                                                 |
| -------------------------- | -------------- | -------- | ------------------------------------------------------------------------------------- |
| `title`                    | string         | yes      | 1–200 characters                                                                      |
| `slug`                     | string         | yes      | Lowercase words and dashes, max 120, unique. The URL is `/blog/<slug>`.               |
| `excerpt`                  | string         | yes      | The TL;DR, 1–500 characters. Shown on cards, at the top of the post and in the email. |
| `content`                  | string         | yes      | Markdown. See [writing-guide.md](writing-guide.md) for what renders.                  |
| `categoryIds`              | number[]       | no       | Technology ids, max 30. Default `[]`.                                                 |
| `aiSummary`                | string \| null | no       | Plain text, max 1,200 characters. Shows the AI summary button when set.               |
| `coverImageId`             | number \| null | no       | A `READY` image's media id (section 6).                                               |
| `projectId`                | number \| null | no       | Puts the post in that project's series.                                               |
| `seriesOrder`              | number \| null | no       | Part number, 1–999, unique within the project. Needs `projectId`.                     |
| `canonicalUrl`             | URL \| null    | no       | Only if first published elsewhere.                                                    |
| `mediumUrl`, `hashnodeUrl` | URL \| null    | no       | Shown as "Also published on" links.                                                   |
| `notifySubscribers`        | boolean        | no       | Email subscribers the first time it goes live. Default `true`.                        |

On `PATCH`, send only what changes; fields you leave out keep their values. Renaming the slug of a live post makes the old URL redirect to the new one.

**AdminPostSummary:** `{ id, slug, title, state, publishedAt, updatedAt, project: { id, title } | null, seriesOrder }`

**AdminPost:** the summary plus `excerpt, content, aiSummary, coverImageId, coverImage, categoryIds, projectId, canonicalUrl, mediumUrl, hashnodeUrl, notifySubscribers, previewVersion, launchedAt`.

---

## 4. Projects

Same routes as posts, under `/admin/projects`. `DELETE` also deletes the project's series posts, which are listed in `seriesPosts` beforehand.

**CreateProject**

| Field                  | Type           | Required        | Rules                                                                    |
| ---------------------- | -------------- | --------------- | ------------------------------------------------------------------------ |
| `title`                | string         | yes             | 1–160 characters                                                         |
| `slug`                 | string         | yes             | As for posts. The URL is `/projects/<slug>`.                             |
| `summary`              | string         | yes             | 1–400 characters, shown on cards                                         |
| `content`              | string         | no              | Markdown case study. Default `""`.                                       |
| `type`                 | enum           | no              | `PROFESSIONAL` or `PERSONAL` (default `PERSONAL`)                        |
| `company`              | string \| null | if professional | Max 120. Required when `type` is `PROFESSIONAL`.                         |
| `role`                 | string \| null | no              | Max 120                                                                  |
| `highlights`           | string[]       | no              | Key results shown first: at most 5, each 1–160 characters. Default `[]`. |
| `categoryIds`          | number[]       | no              | Default `[]`                                                             |
| `aiSummary`            | string \| null | no              | Max 1,200 characters                                                     |
| `repoUrl`, `liveUrl`   | URL \| null    | no              |                                                                          |
| `coverImageId`         | number \| null | no              |                                                                          |
| `featured`             | boolean        | no              | Shown on the home page. Default `false`.                                 |
| `sortOrder`            | integer        | no              | Lower comes first. Default `0`.                                          |
| `startedAt`, `endedAt` | date \| null   | no              | `endedAt` null means ongoing                                             |
| `notifySubscribers`    | boolean        | no              | Default `true`                                                           |

**AdminProject:** `{ id, slug, title, state, publishedAt, updatedAt, summary, content, type, company, role, highlights, aiSummary, categoryIds, repoUrl, liveUrl, coverImageId, coverImage, featured, sortOrder, startedAt, endedAt, notifySubscribers, previewVersion, launchedAt, seriesPosts: [{ id, title, seriesOrder, state }] }`

---

## 5. Publishing

New items are drafts. Visibility changes through one endpoint, for posts and projects alike:

`POST /admin/{posts,projects}/:id/visibility` → `200` with the updated item

| Body                                                            | Effect                                                                                       |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `{ "action": "publish" }`                                       | Live now. Publishing an item that is already live changes nothing.                           |
| `{ "action": "schedule", "publishAt": "2026-12-30T04:30:00Z" }` | Goes live at that time (UTC), at least 2 minutes ahead. Not allowed for a live item (`400`). |
| `{ "action": "draft" }`                                         | Back to draft: unpublishes, or cancels a schedule.                                           |

What happens when an item goes live (now, or at its scheduled time, within about a minute):

1. The website refreshes the affected pages straight away.
2. If `notifySubscribers` is true and it has never been live before, every active subscriber gets one email. Unpublishing and publishing again never sends a second one.

> [!WARNING]
> Publishing a post with `notifySubscribers: true` emails your subscribers. For tests, set it to `false`, or use the test email below.

**Editing a live item through the API** updates it in the database immediately, but the website shows the change within a few minutes, when its cache refreshes. Saving in the admin page refreshes the pages straight away.

**Other actions**

| Method | Path                                              | Returns                                                         |
| ------ | ------------------------------------------------- | --------------------------------------------------------------- |
| `POST` | `/admin/{posts,projects}/:id/preview-link`        | `{ url, expiresAt }`: a private link to the draft, valid 7 days |
| `POST` | `/admin/{posts,projects}/:id/preview-link/revoke` | `204`: every preview link for that item stops working           |
| `POST` | `/admin/{posts,projects}/:id/test-email`          | Sends the announcement email to you only, subject `[TEST]`      |

---

## 6. Images

Upload an image in three steps, or upload it on the admin's **Media** page and copy its path.

1. `POST /admin/media/uploads` with

   ```json
   {
     "kind": "IMAGE",
     "contentType": "image/webp",
     "sizeBytes": 183422,
     "width": 1600,
     "height": 900,
     "alt": "Architecture diagram"
   }
   ```

   - `kind`: `IMAGE` (webp, jpeg, png or gif, up to 5 MB) or `RESUME` (pdf, up to 2 MB). SVG is never allowed.
   - Returns `{ mediaId, url, fields, path }`.

2. Send the file straight to S3: a `multipart/form-data` POST to `url`, with every entry of `fields`, then the file as `file` (last). The link is valid for 5 minutes and only accepts the declared type and size.

3. `POST /admin/media/:mediaId/complete` (no body). The image becomes `READY`.

Then use `path` (e.g. `/media/images/2026/12/<uuid>.webp`) in Markdown as `![alt](path "Caption")`, or `mediaId` as `coverImageId`. Uploading a `RESUME` replaces the one served at `/resume`.

| Method   | Path               | Notes                            |
| -------- | ------------------ | -------------------------------- |
| `GET`    | `/admin/media`     | `?kind=IMAGE\|RESUME&page&limit` |
| `PATCH`  | `/admin/media/:id` | `{ "alt": "…" }`                 |
| `DELETE` | `/admin/media/:id` | `204`                            |

---

## 7. Milestones

Dated moments shown on `/journey` next to projects and posts: promotions, awards, talks, certifications, launches. A change shows on the site straight away. Roles and education come from the site's own content, so there's no need to add them here.

| Method   | Path                    | Body                         | Returns                     |
| -------- | ----------------------- | ---------------------------- | --------------------------- |
| `GET`    | `/admin/milestones`     |                              | `Milestone[]`, newest first |
| `POST`   | `/admin/milestones`     | `CreateMilestone`            | `201` `Milestone`           |
| `PATCH`  | `/admin/milestones/:id` | any `CreateMilestone` fields | `Milestone`                 |
| `DELETE` | `/admin/milestones/:id` |                              | `204`                       |

**CreateMilestone**

```json
{
  "date": "2025-04-01",
  "kind": "PROMOTION",
  "title": "Promoted to Software Engineer (L4)",
  "description": "A double promotion, from L2 to L4.",
  "url": null
}
```

- `date`: required, a day (`YYYY-MM-DD`). Any time of day is dropped.
- `kind`: `ROLE`, `PROMOTION`, `AWARD`, `TALK`, `CERTIFICATION`, `EDUCATION`, `LAUNCH` or `OTHER` (default).
- `title`: required, up to 120 characters. `description`: up to 500 (default empty). `url`: optional link, `null` or `""` to clear it.

**Milestone:** `{ id, date, kind, title, description, url }`, with `date` as `YYYY-MM-DD`. The public list is `GET /milestones` (no token).

---

## 8. Example: create and publish a post

With `curl` (on Windows use `curl.exe`; the JSON goes in a file to avoid quoting trouble):

```bash
# 1. Get a token once (valid 90 days); copy "token" from the response
curl -H "Content-Type: application/json" \
  -d '{"username":"YOUR-USERNAME","password":"…"}' https://ritviksarans.me/api/auth/token
TOKEN="paste-the-token"

# 2. Find the technology ids
curl -H "Authorization: Bearer $TOKEN" https://ritviksarans.me/api/admin/categories

# 3. Create the draft (post.json below); the response has its id
curl -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d @post.json \
  https://ritviksarans.me/api/admin/posts

# 4. Check it privately, then publish
curl -H "Authorization: Bearer $TOKEN" -X POST https://ritviksarans.me/api/admin/posts/42/preview-link
curl -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"action":"publish"}' \
  https://ritviksarans.me/api/admin/posts/42/visibility
```

`post.json`:

```json
{
  "title": "Why I moved my email queue to Postgres",
  "slug": "postgres-email-queue",
  "excerpt": "One table, a retry column and a unique key replaced a separate queue for my newsletter.",
  "content": "## The problem\n\nEmails must never go out twice.\n\n> [!TIP]\n> A unique dedupe key makes retries safe.\n",
  "categoryIds": [3, 7],
  "aiSummary": "The post explains an outbox table in PostgreSQL used as an email queue.",
  "notifySubscribers": true
}
```

A project works the same way at `/admin/projects`, for example:

```json
{
  "title": "Multi-tenant onboarding SaaS",
  "slug": "multi-tenant-onboarding-saas",
  "summary": "A self-service onboarding platform live for 10 enterprise clients.",
  "type": "PROFESSIONAL",
  "company": "TeamLease",
  "role": "Software Engineer",
  "highlights": ["Live for 10 enterprise clients", "5,000+ documents verified"],
  "categoryIds": [1, 4, 9],
  "featured": true,
  "notifySubscribers": false
}
```
