import { MILESTONE_KIND_LABELS } from '@portfolio/shared';
import type { Milestone, PostSummary, ProjectSummary } from '@portfolio/shared';
import type { Experience } from '@/content/site';

/** One dated entry on the Journey timeline. Plain data, so a client component can filter it. */
export interface JourneyEntry {
  id: string;
  group: JourneyGroup;
  /** Sort key: YYYY-MM-DD. */
  date: string;
  /** How precise the date is, for display. */
  precision: 'day' | 'month' | 'year';
  label: string;
  title: string;
  description?: string;
  href?: string;
  external?: boolean;
}

export type JourneyGroup = 'projects' | 'writing' | 'milestones';

export const JOURNEY_GROUPS: { value: JourneyGroup; label: string }[] = [
  { value: 'projects', label: 'Projects' },
  { value: 'writing', label: 'Writing' },
  { value: 'milestones', label: 'Milestones' },
];

export interface JourneySources {
  projects: ProjectSummary[];
  posts: PostSummary[];
  milestones: Milestone[];
  experience: Experience[];
  education?: { degree: string; school: string; years: string };
}

/** Merges projects, posts, milestones and career history into one list, newest first. */
export function buildJourney(sources: JourneySources): JourneyEntry[] {
  const entries: JourneyEntry[] = [];

  for (const project of sources.projects) {
    const date = project.startedAt ?? project.publishedAt;
    if (!date) continue;
    entries.push({
      id: `project-${project.slug}`,
      group: 'projects',
      date: date.slice(0, 10),
      precision: project.startedAt ? 'month' : 'day',
      label: project.type === 'PROFESSIONAL' ? 'Work project' : 'Side project',
      title: project.title,
      description: project.summary,
      href: `/projects/${project.slug}`,
    });
  }

  for (const post of sources.posts) {
    if (!post.publishedAt) continue;
    entries.push({
      id: `post-${post.slug}`,
      group: 'writing',
      date: post.publishedAt.slice(0, 10),
      precision: 'day',
      label: `Wrote · ${post.readingMinutes} min read`,
      title: post.title,
      description: post.excerpt,
      href: `/blog/${post.slug}`,
    });
  }

  for (const milestone of sources.milestones) {
    entries.push({
      id: `milestone-${milestone.id}`,
      group: 'milestones',
      date: milestone.date,
      precision: 'day',
      label: MILESTONE_KIND_LABELS[milestone.kind],
      title: milestone.title,
      description: milestone.description || undefined,
      href: milestone.url ?? undefined,
      external: Boolean(milestone.url),
    });
  }

  for (const experience of sources.experience) {
    // Roles are listed newest first; the oldest one is when I joined.
    const roles = [...experience.roles].sort((a, b) => a.start.localeCompare(b.start));
    roles.forEach((role, index) => {
      entries.push({
        id: `role-${experience.company}-${role.start}`,
        group: 'milestones',
        date: `${role.start}-01`,
        precision: 'month',
        label: index === 0 ? 'Joined' : 'New role',
        title: role.title,
        description: experience.company,
      });
    });
  }

  const graduated = sources.education?.years.match(/(\d{4})\D*$/)?.[1];
  if (sources.education && graduated) {
    entries.push({
      id: 'education',
      group: 'milestones',
      date: `${graduated}-06-01`,
      precision: 'year',
      label: 'Graduated',
      title: sources.education.degree,
      description: sources.education.school,
    });
  }

  return entries.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export function formatJourneyDate(entry: Pick<JourneyEntry, 'date' | 'precision'>): string {
  if (entry.precision === 'year') return entry.date.slice(0, 4);
  return new Date(`${entry.date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: entry.precision === 'day' ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}
