# Hosting ritviksarans.me

How this portfolio is built, how it runs on AWS, what was done to host it, and why it is set up this way.

**Live site:** https://ritviksarans.me

> **Updated for spec 001 (Dec 2026):** the admin API key is gone; the admin signs in at `/admin`. The server now also needs the secrets, S3 bucket and SES settings listed in [`env.production.example`](env.production.example), and an IAM role on the instance with S3 and SES access (see the main [README](../README.md#services-in-production)). Where this document mentions `ADMIN_API_KEY` or `x-api-key`, that describes the first version.

---

## 1. The big picture

The site is three applications in one repository, running as four containers on one small AWS server.

```
                        Internet
                           │
              ritviksarans.me (Hostinger DNS)
                 A @   → <server-ip>
                 CNAME www → ritviksarans.me
                           │
┌──────────────────────────┼──────────────────────────────────────────┐
│ AWS · ap-southeast-2 (Sydney)                                       │
│                          │                                          │
│  Security group: only 80 (HTTP) and 443 (HTTPS) open to the world   │
│                          │                                          │
│  ┌───────────────────────┼───────────────────────────────────────┐  │
│  │ EC2 t4g.small "Batman" · Ubuntu 26.04 ARM64 · Elastic IP      │  │
│  │                       ▼                                       │  │
│  │  ┌─────────────────────────────────────┐                      │  │
│  │  │ caddy  :80 :443                     │ HTTPS certificates   │  │
│  │  │  /api/*  → api:4000                 │ (Let's Encrypt,      │  │
│  │  │  else    → web:3001                 │  auto-renewed)       │  │
│  │  └──────────┬──────────────────┬───────┘                      │  │
│  │             ▼                  ▼                              │  │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌─────────────┐  │  │
│  │  │ web  (Next.js)   │─▶│ api  (NestJS)    │─▶│ db          │  │  │
│  │  │ :3001            │  │ :4000            │  │ Postgres 17 │  │  │
│  │  └──────────────────┘  └──────────────────┘  └──────┬──────┘  │  │
│  │                                                     ▼         │  │
│  │                                          Docker volume        │  │
│  │                                          (data survives       │  │
│  │                                           restarts/redeploys) │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

Only Caddy is reachable from the internet. The website, API and database talk to each other over a private Docker network.

---

## 2. How the application is built

### 2.1 Repository layout (npm workspaces monorepo)

```
apps/web          Next.js 16 – the public website
apps/api          NestJS 12 + Prisma 7 – the REST API
packages/shared   Zod schemas + TypeScript types used by both
deploy/           Everything needed to run it in production (this folder)
```

### 2.2 `packages/shared`: one contract for both sides

Every piece of content (profile, project, post) is described once as a **Zod schema**.

- The **API** uses these schemas to validate incoming requests.
- The **website** uses the TypeScript types generated from them.

If a field changes, both sides stop compiling until they agree, so the frontend and backend cannot silently drift apart.

### 2.3 `apps/api`: NestJS REST API

Every feature (`profile`, `projects`, `posts`) follows the same four layers:

| Layer      | Responsibility                                          |
| ---------- | ------------------------------------------------------- |
| Controller | HTTP routes; validates input with the shared schemas    |
| Service    | Business rules (e.g. only published posts are public)   |
| Repository | The *only* code that talks to the database (Prisma)     |
| Mapper     | Converts a database row into the public response shape  |

Other details:

- **Prisma 7** with the `pg` driver adapter talks to PostgreSQL. The schema lives in `apps/api/prisma/schema.prisma`, and migrations are versioned in `prisma/migrations`.
- **Reads are public. Writes need an `x-api-key` header** that matches `ADMIN_API_KEY`. Routes marked `@AdminOnly()` are guarded.
- **Environment variables are validated with Zod at startup.** A missing or invalid setting stops the API from booting with a clear message, instead of failing later.
- **`GET /api/health`** checks database connectivity. Docker uses it to decide when the API is healthy.

### 2.4 `apps/web`: Next.js 16 website

- **App Router with Server Components.** Pages are rendered on the server, so very little JavaScript is sent to the browser.
- **All content comes through one file, `src/lib/content.ts`.** Every function there uses `'use cache'` plus `cacheLife('minutes')`.
  - Pages are **pre-built at build time**, so the first visitor gets a ready-made page.
  - Each cached result is **refreshed in the background every few minutes**, so a new post shows up without a redeploy.
- **The website talks to the API server-to-server** (`API_URL=http://api:4000/api`, inside Docker). The browser never calls the API for page content.
- Routes: `/`, `/projects`, `/projects/[slug]`, `/blog`, `/blog/[slug]`, `/blog/tags/[tag]`, `/about`, plus `sitemap.xml`.
- Styling uses Tailwind CSS 4. Markdown articles are rendered with `react-markdown` and `remark-gfm`.

### 2.5 What happens when someone opens the site

```
1. Browser resolves ritviksarans.me  →  <server-ip> (Hostinger DNS)
2. Browser connects on 443           →  Caddy presents the Let's Encrypt certificate
3. Caddy sees path "/blog"           →  forwards to web:3001
4. Next.js serves the page from its cache
   (if the cache is older than a few minutes, it re-fetches
    http://api:4000/api/posts in the background)
5. API → repository → Postgres → mapper → JSON → Next.js → HTML → browser
```

A request to `https://ritviksarans.me/api/...` goes from Caddy straight to the API. That is how you add or edit content with the admin key.

---

## 3. The deployment files

| File                       | Purpose |
| -------------------------- | ------- |
| `Dockerfile`               | One multi-stage build for the whole monorepo with two final targets, `api` and `web`. It installs all workspaces, builds `shared`, then builds the chosen app. The API image runs `prisma migrate deploy` before starting, so the database schema is always up to date. |
| `docker-compose.prod.yml`  | Defines the four services (`db`, `api`, `web`, `caddy`), their health checks, start order, persistent volumes, and which ports are exposed. |
| `Caddyfile`                | `www.` redirects to the bare domain. `/api/*` goes to the API, and everything else goes to the website. Caddy handles HTTPS automatically. |
| `env.production.example`   | Template for `deploy/.env` on the server: `DOMAIN`, `POSTGRES_PASSWORD`, `ADMIN_API_KEY`. |
| `server-setup.sh`          | One-time server setup: 2 GB swap, Docker Engine + Compose, log rotation. |
| `deploy.sh`                | Builds and starts everything in the right order (see 3.1). Safe to run again for every update. |
| `../.dockerignore`         | Keeps `node_modules`, build output and **all `.env` files** out of the images. |

### 3.1 Why the deploy runs in two phases

The website's build **pre-renders pages using live data from the API**, so the API must already be running when the website is built:

```
deploy.sh
 ├─ 1. docker compose up --build --wait db api   (database + API, wait until healthy)
 ├─ 2. docker compose build web                  (Next.js build calls http://localhost:4000/api)
 ├─ 3. docker compose up --wait                  (start web + caddy, wait until healthy)
 └─ 4. docker image prune                        (free disk space)
```

During phase 2 the website build uses the server's own network (`network: host`). That is why the API's port 4000 is published, but only on `127.0.0.1`, so it is never reachable from the internet.

---

## 4. What was done to host it, step by step

### Step 1: Pick the architecture

The aim was HTTPS hosting paid entirely from the account's free credits, with nothing that adds a monthly charge. That ruled out:

- **Load balancer** (~$16/mo): Caddy terminates HTTPS on the server instead.
- **RDS database** (~$15+/mo): Postgres runs in a container instead.
- **NAT gateway, Route 53 hosted zone** (paid extras): DNS stays at Hostinger instead.

The result is **one ARM (Graviton) server running Docker Compose**.

### Step 2: Connect the AWS CLI

- Installed AWS CLI v2 with `winget`.
- Created an IAM user `deployer` with `AmazonEC2FullAccess` and ran `aws configure`. The keys stay only on the local machine.
- **Problem:** Avast's "HTTPS scanning" replaces certificates with its own, so the CLI rejected every connection (`CERTIFICATE_VERIFY_FAILED`).
  **Fix:** built a CA bundle from the CLI's standard certificates plus Avast's root certificate, which Windows already trusts, and pointed the CLI at it (`ca_bundle` in `~/.aws/config`). Certificate checking stays on.

### Step 3: Find a region that is allowed

- **Problem:** EC2 calls in Mumbai and several other regions failed with an *explicit deny from an organization service control policy (SCP)*. The account belongs to an AWS Organization that only allows certain regions.
- **Finding:** the existing instance "Batman" was in **ap-southeast-2 (Sydney)**, and EC2 works there. AWS also lists t4g.small as free-tier eligible in that region, so Sydney was used.

### Step 4: Prepare the server (reused "Batman")

| Setting        | Value |
| -------------- | ----- |
| Instance type  | t4g.small (2 vCPU, 2 GB RAM, ARM64 Graviton) |
| OS             | Ubuntu 26.04 LTS ARM64 |
| Disk           | 20 GB gp3 |
| Region / AZ    | ap-southeast-2 / ap-southeast-2b |

Actions taken:

1. **Security group.** Added HTTPS: TCP 443 and UDP 443 (UDP is for HTTP/3) from anywhere. HTTP 80 was already open; Caddy needs it for certificate checks and to redirect to HTTPS.
2. **Elastic IP.** Allocated `<server-ip>` and attached it. Without it, the public IP changes on every stop/start and the domain would break.
3. **Started the instance.**
4. **SSH access.**
   - **Problem:** the home internet connection's public IP changes every few minutes, so a single-IP SSH rule kept going stale.
   - **Fix:** with explicit approval, SSH was allowed from the provider's range (`<your provider's range>`) **only while working on the server**, then removed again. Logging in still needs the `.pem` key.
5. Ran `server-setup.sh`: 2 GB swap (a Next.js build can use more than 2 GB of RAM), Docker 29 + Compose v5, and Docker log rotation.

### Step 5: Ship the code and secrets

- Packed the repo into a tarball **without** `node_modules`, build output, `.git`, `.env` files or keys, and copied it to `~/portfolio` with `scp`. (The repo has no Git remote yet.)
- Created `deploy/.env` **on the server**, with `POSTGRES_PASSWORD` and `ADMIN_API_KEY` generated there by `openssl rand -hex 32`. The secrets were never on the laptop or in this conversation. The file is `chmod 600`.

### Step 6: First deploy, and the fixes it needed

1. **Run 1:** the database and API built and started fine, but the website build failed:
   > When using Cache Components, all `generateStaticParams` functions must return at least one result.

   The production database was empty, so `/blog/[slug]` and `/blog/tags/[tag]` had nothing to pre-build.
2. **Fix:** ran the project's seed script inside the API container. It added the profile, 1 experience entry, 3 projects and 1 published post.
3. **Run 2:** all four containers healthy, and the site was served at `https://54-66-218-118.sslip.io`. That free hostname always resolves to the IP inside it, which allowed a real certificate before a domain existed.

Long builds were started with `nohup` on the server and checked over short SSH connections, so a dropped connection (from the changing home IP) couldn't stop a deploy.

### Step 7: Connect the domain

1. Bought **ritviksarans.me** at Hostinger.
2. In Hostinger DNS, set the records (TTL 300):

   | Type  | Name  | Value             |
   | ----- | ----- | ----------------- |
   | A     | `@`   | `<server-ip>`   |
   | CNAME | `www` | `ritviksarans.me` |

3. Checked that both names resolve to the server on Google DNS (8.8.8.8) and Cloudflare DNS (1.1.1.1).
4. Changed `DOMAIN=ritviksarans.me` in `deploy/.env` on the server and ran `deploy.sh` again. The website was rebuilt so its absolute URLs (sitemap, links) use the new domain, and the API's CORS origin was updated.
5. Caddy obtained Let's Encrypt certificates for `ritviksarans.me` and `www.ritviksarans.me` automatically.

### Step 8: Verify and lock down

| Check                                    | Result |
| ---------------------------------------- | ------ |
| `https://ritviksarans.me/`               | 200 |
| `https://ritviksarans.me/blog`           | 200 |
| `https://ritviksarans.me/api/health`     | 200 |
| `https://www.ritviksarans.me/`           | 301 → `https://ritviksarans.me/` |
| `http://ritviksarans.me/`                | 308 → `https://ritviksarans.me/` |
| Certificate                              | Let's Encrypt, valid to March 2027, auto-renewed |

Finally, the SSH rule was removed. **Open ports: 80 and 443 only.**

---

## 5. Advantages of this setup

| Advantage | Why |
| --- | --- |
| **Cheap** | About $15–17/month (instance ~$12, disk ~$1.60, public IPv4 ~$3.60), all paid from free credits. A managed equivalent (ECS + RDS + load balancer) would be about $50–80/month. |
| **HTTPS with zero maintenance** | Caddy gets, installs and renews certificates by itself, and redirects HTTP to HTTPS. |
| **Small attack surface** | Only Caddy is public. The database has no published port, the API port is bound to localhost, and SSH is closed when not in use. |
| **Same on every machine** | The same Docker images run locally and in production. Nothing is installed on the server except Docker. |
| **Fast pages** | Pages are pre-rendered and cached, then refreshed in the background. Visitors rarely wait for the database. |
| **Content updates without a redeploy** | Writing through the API shows up on the site within minutes thanks to `cacheLife`. |
| **Safe schema changes** | Prisma migrations run automatically every time the API starts. |
| **Self-healing** | `restart: unless-stopped` plus health checks bring containers back after a crash or reboot. |
| **Energy- and cost-efficient CPU** | Graviton (ARM) instances are cheaper than the equivalent x86 ones for the same work. |
| **Portable** | Any Linux server with Docker can run this folder, with no lock-in to AWS-specific services. |

## 6. Trade-offs and limits (be aware)

| Limit | What it means | How to improve later |
| --- | --- | --- |
| **One server** | If the server or its availability zone goes down, the site is down. | Fine for a portfolio. If needed, move to ECS/Fargate behind a load balancer. |
| **No automatic backups yet** | The database lives on the server's disk. Losing the disk means losing content not in `seed.ts`. | Turn on a daily EBS snapshot policy (Data Lifecycle Manager), or a nightly `pg_dump` to S3. Both cost very little. |
| **Builds happen on the server** | Each deploy uses CPU and RAM on the live server for a few minutes. | Build images in GitHub Actions and push them to a registry, so the server only pulls. |
| **Manual deploys** | Updating the site means copying code and running `deploy.sh`. | Push the repo to GitHub, then automate the deploy with GitHub Actions. |
| **Disk** | 20 GB, about 6 GB free after the images. | `docker system prune` occasionally, or grow the EBS volume. |
| **Credits run out** | About 5–6 months of $98.50. | Set an AWS Budget alert, and plan for ~$17/month afterwards (less with a Savings Plan, or with a smaller instance plus prebuilt images). |
| **Empty-blog build failure** | The website build fails if there are zero published posts. | Make the blog's `generateStaticParams` handle an empty list. |

---

## 7. Day-to-day operations

All commands run **on the server**, from `~/portfolio/deploy`. To get in, add a temporary SSH rule for your current IP in the security group, then:

```bash
ssh -i ~/.ssh/<your-key>.pem ubuntu@<server-ip>
cd ~/portfolio/deploy
```

| Task | Command |
| --- | --- |
| Status of all containers | `docker compose -f docker-compose.prod.yml ps` |
| Follow logs of one service | `docker compose -f docker-compose.prod.yml logs -f web` (or `api`, `db`, `caddy`) |
| Redeploy after copying new code | `bash deploy.sh` |
| Restart one service | `docker compose -f docker-compose.prod.yml restart api` |
| Re-run the seed | `docker compose -f docker-compose.prod.yml exec api npm run db:seed` |
| Database backup | `docker compose -f docker-compose.prod.yml exec -T db pg_dump -U portfolio portfolio > ~/backup-$(date +%F).sql` |
| Disk usage | `df -h /` and `docker system df` |
| Change the domain | Edit `DOMAIN=` in `.env`, then `bash deploy.sh` |

**Updating the site:** copy the new code to `~/portfolio` (or `git pull` once the repo is on GitHub), run `bash deploy.sh`, then remove the SSH rule again.

**Adding content without a deploy:**

```bash
curl -X POST https://ritviksarans.me/api/posts \
  -H "x-api-key: <ADMIN_API_KEY from deploy/.env on the server>" \
  -H "content-type: application/json" \
  -d '{ "slug": "...", "title": "...", "excerpt": "...", "content": "...", "tags": [], "status": "PUBLISHED" }'
```

---

## 8. Quick reference

| Item | Value |
| --- | --- |
| Domain | `ritviksarans.me` (registrar and DNS: Hostinger) |
| Server | EC2 t4g.small "Batman", Ubuntu 26.04 ARM64, Sydney (`ap-southeast-2`) |
| Public IP | `<server-ip>` (Elastic IP) |
| Open ports | 80, 443 (TCP) and 443 (UDP) |
| App directory | `/home/ubuntu/portfolio` |
| Secrets | `/home/ubuntu/portfolio/deploy/.env` (server only, `chmod 600`) |
| SSH key | `<your-key>.pem` (user `ubuntu`) |
| Certificates | Let's Encrypt via Caddy, stored in the `caddy-data` volume |
| Database data | Docker volume `portfolio_db-data` |
