# Spec 002: A portfolio that shows expertise at a glance

|               |                                                                  |
| ------------- | ---------------------------------------------------------------- |
| **Status**    | Built 2026-12-26, with the changes in section 8                  |
| **Owner**     | Ritvik                                                           |
| **Created**   | 2026-12-26                                                       |
| **Builds on** | [Spec 001](001-admin-cms.md), [Architecture](../architecture.md) |

## 1. Summary

The site works, is fast and is easy to publish to. But it reads like a well-made template: the impact is in paragraphs, every page looks alike, and nothing shows the journey the content is meant to tell. This spec makes the site answer a recruiter's three questions within 30 seconds:

1. **What can this person do?** Impact numbers and skills backed by evidence.
2. **How good are they?** Case studies with architecture, trade-offs and results.
3. **How do they think and grow?** A journey timeline that links projects, posts and milestones.

It also fixes the problems found in the review (section 2) and gives the site a more distinctive look.

## 2. Review findings (live site, 2026-12-26)

| #   | Finding                                                                                                                                          | Impact                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| F1  | The hero headline is the whole resume headline ("Full Stack Engineer • Backend & Distributed Systems • AI-Driven Development"), three lines tall | The first thing a visitor reads is a list, not a hook |
| F2  | Impact numbers (10 enterprise clients, 20 microservices, 60% less effort, 5,000+ documents) are buried in sentences                              | Skimmers miss the strongest evidence                  |
| F3  | The home page has two newsletter forms (a card and the footer)                                                                                   | Repetition, wasted space                              |
| F4  | On narrow phones the header links don't fit (no compact menu)                                                                                    | Navigation can be cut off on mobile                   |
| F5  | Skill chips are plain text: nothing shows where a skill was used                                                                                 | Claims without evidence                               |
| F6  | Project cards have no visual (cover images are optional and unused)                                                                              | Every card looks the same                             |
| F7  | No way to see the progression over time (projects, posts, promotions together)                                                                   | The "journey" isn't visible                           |
| F8  | Case studies have no standard structure or diagrams                                                                                              | Depth depends on each write-up                        |
| F9  | Colour mode follows the OS only                                                                                                                  | Minor: no toggle                                      |

## 3. Proposals

Each item is independent. Pick any; the phases in section 5 suggest an order.

### P1. Hero and impact strip (F1, F2)

- A short hook as the headline, e.g. "I build multi-tenant SaaS and distributed systems.", with the role line ("Full Stack Engineer · Backend & Distributed Systems · AI-driven development") as smaller text above it.
- An **impact strip** under the hero: 4 big numbers with labels, e.g. `10` enterprise clients live · `20` microservices · `60%+` less developer effort · `5,000+` documents verified. Each links to the project that proves it.
- Kept in `content/site.ts` (no admin needed). Static, no extra requests.

### P2. Skills with evidence (F5)

- Each skill chip links to its `/tech/[slug]` page and shows how many projects and posts use it ("NestJS · 2 projects · 1 post").
- Skills with no projects or posts stay plain.
- Tech pages get a one-line intro per skill (optional, set in the admin) and years of use (from the projects' dates).

### P3. Journey timeline: `/journey` (F7)

- One chronological page that mixes:
  - **projects** (start and end dates),
  - **posts** (publish date; series posts grouped under their project),
  - **milestones**: promotions, awards, talks, certifications (new content type, managed in the admin: date, title, short text, optional link and icon).
- Filter by kind and by technology. Grouped by year, newest first.
- Linked from the header and the home page ("See the journey").
- This is the core of "documenting the journey": every new project, post or milestone appears here automatically.

### P4. Case study structure and architecture diagrams (F8)

- **Mermaid diagrams** in Markdown: a ` ```mermaid ` block renders as a diagram (architecture, sequence, data flow). Rendered on the server at publish time into a static SVG, so pages stay cached and send no diagram JavaScript.
- **"Insert case study template"** button in the project editor: Context → Problem → Constraints → Approach → Architecture (diagram) → Results (numbers) → Trade-offs → What I'd do differently.
- **Key results** (already there as highlights) shown as number cards at the top of a project page.
- The AI writing guide gets the same structure, so AI-written case studies follow it.

### P5. Recruiter quick view (F2)

- A **"For recruiters"** page (`/hire`) and a matching section on the home page:
  - 30-second summary, roles wanted, location and time zone, notice period (optional), work authorisation (optional);
  - top 3 achievements with links to evidence;
  - Resume download, email, LinkedIn;
  - "Open to work" status from the availability banner.
- Content in `content/site.ts`.

### P6. Visual identity (F6, F9)

- A distinct accent and type treatment: monospace labels for metadata, a subtle grid or gradient behind the hero, stronger card hover states.
- **Project cards with visuals**: the cover image if set; otherwise a generated card showing the project's key metric and tech icons (no upload needed).
- **Light/dark toggle** in the header (remembers the choice, defaults to the OS, no flash on load).
- **Mobile header** (F4): a compact menu below 640 px.
- One newsletter form per page (F3).
- Performance budget stays: static pages, no layout shift, Lighthouse 95+ on mobile.

### P7. Discovery and reading

- **Search everything** (Ctrl/⌘+K): projects, posts and technologies in one box.
- **Pinned posts** and a **"Start here"** list on the blog: the 3 posts that best show how I think.
- **Related posts** at the end of each post (shared technologies).

### P8. Insight for me (admin only)

- **Privacy-friendly view counts** per post and project (no cookies, no third parties, no personal data): a count per page per day, shown in the admin dashboard. Tells me what recruiters actually read.
- **Referrers** summary (LinkedIn, Google, direct), from the same counter.

## 4. Non-goals

- Comments, likes or accounts for visitors.
- Third-party analytics or tracking scripts.
- A contact form (email stays the contact method).
- Rewriting the existing content; that's mine to do.

## 5. Phases

| Phase | Scope                                                              | Why first                                                |
| ----- | ------------------------------------------------------------------ | -------------------------------------------------------- |
| 1     | P1 hero and impact strip, P6 mobile header, single newsletter form | Biggest first-impression gain, small                     |
| 2     | P4 Mermaid diagrams and the case study template                    | Shows depth, which is what sets a backend engineer apart |
| 3     | P3 journey timeline with milestones                                | The core of documenting the journey                      |
| 4     | P2 skills with evidence, P5 recruiter page                         | Turns claims into evidence                               |
| 5     | P6 visual identity (cards, theme toggle, accent)                   | Polish once the structure is right                       |
| 6     | P7 search and reading, P8 view counts                              | Nice to have                                             |

Each phase ends with lint, tests, a build, Conventional Commits, an architecture update, and a deploy.

## 6. Acceptance criteria (by proposal)

- [x] P1: The hero headline fits in two lines on a 1280 px screen; four impact numbers are visible without scrolling on desktop; each links to its evidence.
- [x] P2: Every skill used by a live project or post links to its tech page and shows the counts.
- [x] P3: `/journey` lists live projects, live posts and milestones in date order, grouped by year, filterable by kind; a new milestone added in the admin appears without a redeploy.
- [x] P4: A ` ```mermaid ` block renders as a diagram; pages without diagrams load no diagram code; an invalid diagram shows the code with an error note instead of breaking the page; the editor preview shows it too.
- [x] P5': The home page shows what I'm working on now, with its updated date; editing `content/site.ts` changes it.
- [x] P6: No horizontal scrolling at 360 px; the theme toggle works without a flash; Lighthouse mobile performance and accessibility are 95+.
- [x] P7: Ctrl/⌘+K finds a post by a word in its title or TL;DR within 200 ms.
- [x] P8: View counts appear in the admin; no cookie is set and no IP address is stored.

## 7. Open questions

1. Which proposals to include (all, or a subset)?
2. Recruiter page details: notice period and work authorisation, shown or not?
3. Milestones to start with (promotions and awards from the resume are ready to add).

## 8. Decisions (2026-12-26)

- **Build everything, in the phase order, with my recommendations.**
- **Never look like a job application.** No "For recruiters" or "hire me" page, and no hiring language. P5 is replaced by:
  - **P5'. "Now" section:** what I'm building, learning and writing about right now, on the home page and the journey page (set in `content/site.ts`, with an "updated" date). The details recruiters need (experience, impact, skills, resume, contact) stay on Home and About, presented for any reader.
- **Diagrams render on the server, as planned.** Mermaid 13 renders without a browser, so P4 is unchanged: visitors get static SVG (a light and a dark one) and no diagram JavaScript. Only the admin editor's preview renders in the browser.
- **The journey filters by kind only** (All, Projects, Writing, Milestones), in the browser, so the page stays cached. Milestones, roles and education have no technologies, and `/tech/[slug]` already lists everything for one technology. P3's acceptance criterion changes accordingly.
- **Roles and education come from `content/site.ts`** and appear on the journey automatically; the admin's milestones add promotions, awards, talks and the like.
- **"Start here" is a list of slugs in `content/site.ts`**, not a pinned flag in the database: it changes rarely and needs no admin screen. It shows once the blog has more than 3 posts, so it never just repeats the list.
- **View counts have their own admin page** (Views) rather than a dashboard panel: a total, a daily chart and the top pages and referring sites for 7, 30 or 90 days. Automated browsers and bot user agents aren't counted. Direct visits aren't listed as a referrer.
