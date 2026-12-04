import type { ProjectDetail, ProjectSummary } from '@portfolio/shared';
import type { Project } from '../generated/prisma/client.js';
import { toIso } from '../common/utils/dates.js';

export function toProjectSummary(project: Project): ProjectSummary {
  return {
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    role: project.role,
    techStack: project.techStack,
    repoUrl: project.repoUrl,
    liveUrl: project.liveUrl,
    coverImageUrl: project.coverImageUrl,
    featured: project.featured,
    startedAt: toIso(project.startedAt),
    endedAt: toIso(project.endedAt),
  };
}

export function toProjectDetail(project: Project): ProjectDetail {
  return {
    ...toProjectSummary(project),
    content: project.content,
    updatedAt: project.updatedAt.toISOString(),
  };
}
