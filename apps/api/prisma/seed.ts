/**
 * Fills the database with the site's core content (categories, projects, posts).
 * Safe to re-run: records are upserted by slug. Content created later through the
 * admin is left untouched. Profile and experience live in apps/web/src/content/site.ts.
 * Seeded content is marked as launched, so it is never announced to subscribers.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type CategoryGroup } from '../src/generated/prisma/client.js';
import { slugify } from '@portfolio/shared';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
});

/** Technologies used below, with the group they are listed under. */
const categories: { name: string; group: CategoryGroup }[] = [
  { name: 'TypeScript', group: 'LANGUAGE' },
  { name: 'React', group: 'FRONTEND' },
  { name: 'Module Federation', group: 'FRONTEND' },
  { name: 'Next.js', group: 'FRONTEND' },
  { name: 'Tailwind CSS', group: 'FRONTEND' },
  { name: 'NestJS', group: 'BACKEND' },
  { name: '.NET', group: 'BACKEND' },
  { name: 'Zod', group: 'BACKEND' },
  { name: 'PostgreSQL', group: 'DATA' },
  { name: 'Prisma', group: 'DATA' },
  { name: 'Kafka', group: 'DATA' },
  { name: 'Debezium', group: 'DATA' },
  { name: 'Redis', group: 'DATA' },
  { name: 'AI OCR', group: 'AI' },
  { name: 'Architecture', group: 'OTHER' },
];

const projects = [
  {
    slug: 'multi-tenant-onboarding-saas',
    title: 'Multi-tenant Pre-onboarding SaaS Platform',
    summary:
      'A multi-tenant platform I built solo that turns manual candidate onboarding into an asynchronous, self-service flow. Live for 10 enterprise clients with up to 500 associates each.',
    content: `## The problem

Before a new associate could start, client teams collected and checked their personal and KYC details by hand. It was slow, repetitive and error-prone, and every client wanted the process worded and structured slightly differently.

## What I built

I designed and built the platform as the **only engineer**, from database design to UI, using AI agents throughout. It collects and verifies candidate data *before* onboarding starts, so the slow parts happen asynchronously instead of on day one.

### Hybrid tenant isolation

Each client gets its own subdomain and login, and either a schema in a shared database **or** a dedicated PostgreSQL database, chosen at onboarding. Encryption of selected sensitive fields is switched on per tenant.

### Plug-in architecture

The product is a common core plus modules that are switched on or off per client **through configuration, not custom code**. One codebase serves every client.

### Zero-engineering client onboarding

Adding a client is a **single API call**. Schema or database creation is queued in the background, so a tenant goes live without engineering work.

### No-code form builder

Each client configures its own tabs and fields in a React form builder. Display labels are kept separate from backend tracking keys, so clients can word forms their own way while the system tracks every field consistently.

### AI-powered verification

KYC and UAN plug-ins combine AI-based OCR with external government APIs. Verified data is checked against existing records and synced to multiple downstream systems.

## Outcome

- Live for **10 enterprise clients**, each with up to **500 associates**, and used for our own associates too
- **5,000+ documents** verified automatically, cutting manual checks
- New clients onboard with **no engineering effort**`,
    type: 'PROFESSIONAL' as const,
    company: 'TeamLease Services Limited',
    role: 'Sole engineer: architecture, backend, frontend, AI integration',
    highlights: [
      'Live for 10 enterprise clients with up to 500 associates each',
      '5,000+ documents verified automatically with AI OCR and government APIs',
      'New clients onboard with a single API call and no engineering work',
      'Built solo, from database design to UI',
    ],
    aiSummary: `A multi-tenant SaaS platform that moves candidate onboarding from a manual, day-one process to an asynchronous, self-service flow.

- **Built solo** with AI agents, from database design to UI
- **Hybrid tenant isolation:** a shared schema or a dedicated PostgreSQL database per client, with per-tenant field encryption
- **Configurable, not custom:** plug-in modules and a no-code form builder let one codebase serve every client
- **Impact:** live for 10 enterprise clients and 5,000+ documents verified automatically`,
    categories: ['NestJS', 'React', 'PostgreSQL', 'Kafka', 'Redis', 'AI OCR'],
    featured: true,
    sortOrder: 1,
  },
  {
    slug: 'ai-driven-legacy-modernization',
    title: 'AI-driven Legacy Modernization',
    summary:
      'Rebuilt a legacy .NET monolith into 20 NestJS microservices and 6 React micro-frontends, cut over module by module, with a spec-driven AI workflow that cut developer effort by 60%+.',
    content: `## The problem

A core business system ran as a server-rendered **.NET Framework monolith on SQL Server**. It was hard to change, slow under bulk workloads, and couldn't be replaced in one go because the business depended on it every day.

## Approach

### Incremental cutover

As a core engineer, I helped rebuild it as **20 NestJS microservices** and **6 React micro-frontends** (Module Federation) on PostgreSQL, involved from design through phased rollout. Both systems ran in parallel and modules moved over **one at a time**, while a **sync layer I owned** kept old and new consistent.

### Event-driven processing

Kafka became the async layer between services and for bulk jobs. Calculation-heavy workflows were re-architected into event-driven services, with consumers running in parallel to process large batches much faster than the old synchronous flow.

### Caching shared reference data

A Redis cache for reference data shared across the parallel consumers cut database queries by **60–70%** during bulk runs and fixed the slowness users had been reporting.

### Spec-driven AI development

I made our AI workflow systematic: **legacy code → spec → implementation**. The spec is the single source of truth. AI agents derive the technical design, database schema, tests and code from it, and engineers review every step. Steering files and skills keep agents consistent across a multi-service workspace. The effort goes into the spec, not into the generated documents.

## Outcome

- Monolith replaced by **20 microservices** and **6 micro-frontends** without a big-bang cutover
- Developer effort cut by **60%+** with spec-driven AI development, which I presented to the team
- **60–70% fewer database queries** in bulk processing`,
    type: 'PROFESSIONAL' as const,
    company: 'TeamLease Services Limited',
    role: 'Core engineer; owner of the sync layer and the spec-driven AI workflow',
    highlights: [
      'Monolith replaced by 20 microservices and 6 micro-frontends, one module at a time',
      'Developer effort cut by 60%+ with spec-driven AI development',
      '60–70% fewer database queries in bulk processing',
    ],
    aiSummary: `The rebuild of a legacy .NET monolith into 20 NestJS microservices and 6 React micro-frontends, without a big-bang cutover.

- **Incremental migration:** both systems ran side by side while a sync layer kept them consistent, one module at a time
- **Event-driven bulk processing** on Kafka with parallel consumers, plus a Redis cache that cut database queries by 60–70%
- **Spec-driven AI development:** legacy code → spec → implementation, cutting developer effort by more than 60%`,
    categories: [
      '.NET',
      'NestJS',
      'React',
      'Module Federation',
      'PostgreSQL',
      'Kafka',
      'Debezium',
      'Redis',
    ],
    featured: true,
    sortOrder: 2,
  },
  {
    slug: 'portfolio-platform',
    title: 'Portfolio & Blog Platform',
    summary:
      'This site: a Next.js frontend backed by a NestJS API and PostgreSQL, with short and long forms for every project and post.',
    content: `## Problem

I wanted one place that shows what I build and what I think, without depending on a third-party blogging platform.

## Approach

- **Monorepo** with npm workspaces: \`apps/web\`, \`apps/api\` and \`packages/shared\`
- **Shared contracts:** Zod schemas validate API input and give both apps the same types
- **Layered API:** controller → service → repository, so each layer has one job
- **Cache Components** on the frontend keep pages prerendered and fast while new content appears within minutes

## Outcome

A small, predictable codebase that is easy to extend with new content types.`,
    type: 'PERSONAL' as const,
    company: null,
    role: 'Solo: design, backend, frontend',
    highlights: [
      'One set of Zod contracts shared by the API and the website',
      'Layered NestJS API with unit and end-to-end tests',
    ],
    aiSummary: null,
    categories: ['Next.js', 'NestJS', 'PostgreSQL', 'Prisma', 'Tailwind CSS', 'Zod'],
    featured: false,
    sortOrder: 3,
    startedAt: new Date('2026-12-01'),
  },
];

const posts = [
  {
    slug: 'how-this-site-is-built',
    title: 'How This Site Is Built',
    excerpt:
      'A tour of the architecture behind this portfolio: a Next.js frontend, a NestJS API, PostgreSQL, and one set of shared contracts.',
    content: `## Why build it myself?

Platforms like Medium and Hashnode are great for reach. A personal site is better for **ownership**: one place that collects everything I make and write.

## The architecture

\`\`\`
apps/web  (Next.js)  ──HTTP──▶  apps/api (NestJS)  ──▶  PostgreSQL
            ▲                          ▲
            └──── packages/shared (Zod schemas + types) ────┘
\`\`\`

### Short form and long form

Every project has a *summary* and a full *case study*. Every post has an *excerpt* (the TL;DR) and the full article. Visitors choose how deep to go.

### Cross-posting

When I publish on Medium or Hashnode too, the post stores those links and a **canonical URL**, so search engines know which copy is the original.

## What's next

An admin UI, an RSS feed, and view counts.`,
    categories: ['Architecture', 'Next.js', 'NestJS'],
    publishedAt: new Date('2026-12-04'),
  },
];

async function main(): Promise<void> {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: slugify(category.name) },
      create: { ...category, slug: slugify(category.name) },
      update: category,
    });
  }

  const launched = { status: 'PUBLISHED' as const, launchedAt: new Date() };
  for (const [index, { categories: names, ...project }] of projects.entries()) {
    const data = {
      ...project,
      publishedAt: project.startedAt ?? new Date(Date.UTC(2026, 11, 4, 12, index)),
      categories: { set: names.map((name) => ({ slug: slugify(name) })) },
    };
    await prisma.project.upsert({
      where: { slug: project.slug },
      create: { ...data, ...launched, categories: { connect: data.categories.set } },
      update: data,
    });
  }
  for (const { categories: names, ...post } of posts) {
    const data = { ...post, categories: { set: names.map((name) => ({ slug: slugify(name) })) } };
    await prisma.post.upsert({
      where: { slug: post.slug },
      create: { ...data, ...launched, categories: { connect: data.categories.set } },
      update: data,
    });
  }

  console.log(
    `Seeded ${categories.length} categories, ${projects.length} projects, ${posts.length} posts.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
