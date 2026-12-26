/**
 * Static site content: who I am, experience, skills and contact details.
 * Home, About, Contact, the header and the footer read it. To change them, edit this file and commit.
 */

export interface Role {
  title: string;
  start: string;
  end: string | null;
}

export interface Experience {
  company: string;
  location: string;
  /** Most recent first. */
  roles: Role[];
  highlights: string[];
}

/** A headline number on the home page, linked to the work that proves it. */
export interface Impact {
  value: string;
  label: string;
  href: string;
}

/** One line of the "Now" section: what I'm doing at the moment. */
export interface NowItem {
  label: string;
  text: string;
  href?: string;
}

export interface SkillGroup {
  label: string;
  skills: string[];
}

export const site = {
  name: 'Ritvik Saran S',
  headline: 'Full Stack Engineer • Backend & Distributed Systems • AI-Driven Development',
  /** The home page's main line: what I do, in one sentence. */
  hook: 'I build multi-tenant SaaS and distributed systems.',
  /** Shown under the hero. Keep to four. */
  impact: [
    {
      value: '10',
      label: 'enterprise clients on a SaaS platform I built solo',
      href: '/projects/multi-tenant-onboarding-saas',
    },
    {
      value: '20',
      label: 'microservices in a legacy .NET rebuild',
      href: '/projects/ai-driven-legacy-modernization',
    },
    {
      value: '60%+',
      label: 'less developer effort with spec-driven AI',
      href: '/projects/ai-driven-legacy-modernization',
    },
    {
      value: '5,000+',
      label: 'documents verified with AI OCR',
      href: '/projects/multi-tenant-onboarding-saas',
    },
  ] satisfies Impact[],
  /**
   * What I'm working on right now (home page and /journey). Update it whenever it
   * changes, along with `updated` (YYYY-MM).
   */
  now: {
    updated: '2026-12',
    items: [
      {
        label: 'Building',
        text: 'This site: a Next.js and NestJS platform where I document my projects and what I learn',
        href: '/projects/portfolio-platform',
      },
      {
        label: 'Writing',
        text: 'Problem-solving write-ups that show how I reason through a problem, step by step',
        href: '/blog',
      },
      {
        label: 'Exploring',
        text: 'AI engineering: retrieval (RAG), agents with tools, and how to evaluate them',
      },
    ] satisfies NowItem[],
  },
  /** Slugs of the posts to read first, shown at the top of the blog once it has more than 3 posts. */
  startHere: ['how-this-site-is-built'] as string[],
  location: 'Bengaluru, India',
  shortBio:
    'Full stack engineer with 3+ years building multi-tenant SaaS and distributed systems with React, NestJS, PostgreSQL, Kafka and AWS. I built a SaaS platform solo from database to UI, now live for 10 enterprise clients, and drove spec-driven AI development that cut developer effort by 60%+.',
  /** Markdown, rendered on the About page. */
  longBio: `## What I do

I'm a full stack engineer at **TeamLease Services** in Bengaluru, where I've grown from intern to Software Engineer (L4) in under three years. Most of my work sits where backend architecture meets product: multi-tenant SaaS, event-driven microservices, and the data plumbing that keeps large systems consistent.

Two pieces of work I'm proudest of:

- **A multi-tenant onboarding platform I built solo,** from database design to UI, now live for 10 enterprise clients.
- **A legacy .NET monolith rebuilt** as 20 NestJS microservices and 6 React micro-frontends, cut over one module at a time through a sync layer I owned.

## How I work

**Fundamentals first, tools second.** Stacks change; principles like data modelling, isolation, caching and failure handling don't.

I also take AI-assisted engineering seriously. Rather than ad-hoc prompting, I use a *spec-driven* workflow: legacy code → spec → implementation. The spec is the single source of truth. AI agents derive the technical design, database schema, tests and code from it, and I review every step. That cut developer effort by more than 60% on our team, and I presented the approach so others could adopt it.

## Recognition

- Recognized as **Top Talent**, received **Spot Awards** and nominated for the **Fab Award** at TeamLease
- Promoted **twice in under 3 years**, including a **double promotion** from L2 to L4

## Education

**B.Tech in Biotechnology**, National Institute of Technology (NIT) Warangal, 2018–2022. I came to software from a science background, which is probably why I still like understanding *why* things work, not just *that* they work.

## Outside work

I love puzzles and mental math. I run the Quora space *Mathemagics and Puzzles* (**80k+ followers**), have won Rubik's Cube and mental math competitions, and play chess and cricket. I also write about JavaScript and engineering, here and on Medium and Hashnode.`,

  /** An optional "Open to opportunities" banner on the Contact page. Off by default. */
  availability: { open: false, text: 'Open to backend & full-stack roles' },

  experience: [
    {
      company: 'TeamLease Services Limited',
      location: 'Bengaluru, India',
      roles: [
        { title: 'Software Engineer (L4)', start: '2025-04', end: null },
        { title: 'Assistant Software Development Engineer (L2)', start: '2023-09', end: '2025-03' },
        { title: 'Full Stack Developer Intern', start: '2023-01', end: '2023-08' },
      ],
      highlights: [
        'Built a multi-tenant SaaS platform solo with AI agents, live for 10 enterprise clients with up to 500 associates each',
        'Architected hybrid tenant isolation, selective field encryption and plug-in modules for zero-engineering client onboarding',
        'Rebuilt a legacy .NET monolith into 20 NestJS microservices and 6 React micro-frontends, cut over module by module',
        'Drove spec-driven AI development, cutting developer effort by 60%+',
        'Scaled bulk processing with parallel Kafka consumers and Redis caching, cutting database queries by 60–70%',
        'Promoted twice in under 3 years, including a double promotion from L2 to L4',
      ],
    },
  ] satisfies Experience[],

  education: {
    degree: 'B.Tech in Biotechnology',
    school: 'National Institute of Technology (NIT), Warangal',
    years: '2018 – 2022',
  },

  skills: [
    { label: 'Languages', skills: ['TypeScript', 'JavaScript', 'Python', 'C#', 'SQL'] },
    {
      label: 'Frontend & Backend',
      skills: ['React', 'Module Federation', 'NestJS', 'Node.js', 'FastAPI', '.NET'],
    },
    {
      label: 'Data & Cloud',
      skills: ['PostgreSQL', 'SQL Server', 'Redis', 'Kafka', 'Debezium', 'AWS', 'Docker'],
    },
    { label: 'AI', skills: ['LLMs & AI agents', 'MCP', 'Spec-driven AI development', 'OCR'] },
  ] satisfies SkillGroup[],

  contact: {
    /**
     * Set CONTACT_EMAIL in apps/web/.env.local (and in production) to the address
     * visitors should write to. Falls back to the domain address.
     */
    email: process.env.CONTACT_EMAIL || 'hello@ritviksaran.dev',
    linkedin: 'https://www.linkedin.com/in/ritvik-saran',
    github: 'https://github.com/RitvikSaranS',
  },
} as const;
