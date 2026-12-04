/**
 * Fills the database with starter content so the site renders immediately.
 * Safe to re-run: records are upserted by slug (experiences are replaced).
 * Replace the placeholder text with your own, or edit it later through the API.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
});

const profile = {
  name: 'Your Name',
  headline: 'Software engineer building reliable web products end to end',
  shortBio:
    'I design and ship full-stack applications with TypeScript, from APIs to interfaces, and I write about what I learn along the way.',
  longBio: `## Hi, I'm Your Name

This is the long version of your story. Use it to explain **what drives you**, the problems you enjoy solving and how you work with others.

### What I care about

- Clean, predictable code that teammates can change with confidence
- Shipping small, useful increments
- Writing things down so that others can learn from them

### Outside of work

Hobbies, interests, and anything else that makes you *you*.`,
  location: 'Your City',
  email: 'you@example.com',
  githubUrl: 'https://github.com/your-username',
  linkedinUrl: 'https://www.linkedin.com/in/your-username',
  skills: ['TypeScript', 'Node.js', 'NestJS', 'React', 'Next.js', 'PostgreSQL', 'Prisma', 'Docker'],
};

const experiences = [
  {
    company: 'Current Company',
    role: 'Software Engineer',
    summary: 'One line about the team and what you own.',
    highlights: [
      'An achievement with a measurable outcome',
      'A system you designed or significantly improved',
    ],
    startDate: new Date('2024-01-01'),
    endDate: null,
  },
  {
    company: 'Previous Company',
    role: 'Junior Developer',
    summary: 'One line about the team and what you worked on.',
    highlights: ['Something you shipped and are proud of'],
    startDate: new Date('2022-06-01'),
    endDate: new Date('2023-12-31'),
  },
];

const projects = [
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
- **Incremental static regeneration** on the frontend keeps pages fast without a cache layer

## Outcome

A small, predictable codebase that is easy to extend with new content types.`,
    role: 'Solo: design, backend, frontend',
    techStack: ['Next.js', 'NestJS', 'PostgreSQL', 'Prisma', 'Tailwind CSS', 'Zod'],
    repoUrl: 'https://github.com/your-username/portfolio',
    featured: true,
    sortOrder: 1,
    startedAt: new Date('2026-12-01'),
  },
  {
    slug: 'example-saas-dashboard',
    title: 'Example: SaaS Analytics Dashboard',
    summary:
      'Placeholder project. Replace with something you built, in one or two sentences focused on the outcome.',
    content: `## Problem\n\nWhat was hard, and for whom?\n\n## Approach\n\nKey decisions and trade-offs.\n\n## Outcome\n\nNumbers, if you have them: latency, users, revenue, time saved.`,
    role: 'Full-stack engineer',
    techStack: ['React', 'Node.js', 'PostgreSQL'],
    featured: true,
    sortOrder: 2,
    startedAt: new Date('2025-03-01'),
    endedAt: new Date('2025-09-01'),
  },
  {
    slug: 'example-cli-tool',
    title: 'Example: Developer CLI Tool',
    summary: 'Placeholder project. A small tool that saved your team time.',
    content: `## Problem\n\n...\n\n## Approach\n\n...\n\n## Outcome\n\n...`,
    techStack: ['TypeScript', 'Node.js'],
    featured: false,
    sortOrder: 3,
    startedAt: new Date('2024-05-01'),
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
    tags: ['architecture', 'nextjs', 'nestjs'],
    status: 'PUBLISHED' as const,
    publishedAt: new Date('2026-12-04'),
  },
  {
    slug: 'example-draft-post',
    title: 'Example Draft Post',
    excerpt: 'Drafts are stored but never shown publicly until their status is PUBLISHED.',
    content: 'Work in progress.',
    tags: ['meta'],
    status: 'DRAFT' as const,
  },
];

async function main(): Promise<void> {
  await prisma.profile.upsert({ where: { id: 1 }, create: { id: 1, ...profile }, update: profile });

  // Experiences have no natural key, so the seed replaces the whole list.
  await prisma.$transaction([
    prisma.experience.deleteMany(),
    prisma.experience.createMany({ data: experiences }),
  ]);
  for (const project of projects) {
    await prisma.project.upsert({
      where: { slug: project.slug },
      create: project,
      update: project,
    });
  }
  for (const post of posts) {
    await prisma.post.upsert({ where: { slug: post.slug }, create: post, update: post });
  }

  console.log(
    `Seeded profile, ${experiences.length} experiences, ${projects.length} projects, ${posts.length} posts.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
