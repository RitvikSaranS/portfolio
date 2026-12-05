import {
  deriveState,
  type AdminProject,
  type AdminProjectSummary,
  type ProjectDetail,
  type ProjectSummary,
  type SeriesPostRef,
} from '@portfolio/shared';
import type { Post } from '../generated/prisma/client.js';
import { toCategoryRef } from '../categories/categories.mapper.js';
import { toIso } from '../common/utils/dates.js';
import { toCoverImage } from '../media/media.mapper.js';
import { readingMinutes } from '../posts/reading-time.js';
import type { ProjectWithAdminRelations, ProjectWithCategories } from './projects.repository.js';

export function toProjectSummary(project: ProjectWithCategories): ProjectSummary {
  return {
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    type: project.type,
    company: project.company,
    role: project.role,
    categories: project.categories.map(toCategoryRef),
    repoUrl: project.repoUrl,
    liveUrl: project.liveUrl,
    featured: project.featured,
    coverImage: toCoverImage(project.coverImage),
    startedAt: toIso(project.startedAt),
    endedAt: toIso(project.endedAt),
    publishedAt: toIso(project.publishedAt),
  };
}

export function toSeriesPostRef(post: Post, index: number): SeriesPostRef {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    part: index + 1,
    readingMinutes: readingMinutes(post.content),
    publishedAt: toIso(post.publishedAt),
  };
}

export function toProjectDetail(project: ProjectWithCategories, series: Post[]): ProjectDetail {
  return {
    ...toProjectSummary(project),
    content: project.content,
    highlights: project.highlights,
    hasAiSummary: Boolean(project.aiSummary),
    series: series.map(toSeriesPostRef),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function toAdminProjectSummary(
  project: ProjectWithAdminRelations,
  now: Date,
): AdminProjectSummary {
  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    type: project.type,
    state: deriveState(project.status, project.publishedAt, now),
    publishedAt: toIso(project.publishedAt),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function toAdminProject(project: ProjectWithAdminRelations, now: Date): AdminProject {
  return {
    ...toAdminProjectSummary(project, now),
    summary: project.summary,
    content: project.content,
    company: project.company,
    role: project.role,
    highlights: project.highlights,
    aiSummary: project.aiSummary,
    categoryIds: project.categories.map((category) => category.id),
    repoUrl: project.repoUrl,
    liveUrl: project.liveUrl,
    featured: project.featured,
    sortOrder: project.sortOrder,
    startedAt: toIso(project.startedAt),
    endedAt: toIso(project.endedAt),
    coverImageId: project.coverImageId,
    coverImage: toCoverImage(project.coverImage),
    notifySubscribers: project.notifySubscribers,
    launchedAt: toIso(project.launchedAt),
    previewVersion: project.previewVersion,
    seriesPosts: project.posts.map((post) => ({
      id: post.id,
      title: post.title,
      seriesOrder: post.seriesOrder,
      state: deriveState(post.status, post.publishedAt, now),
    })),
  };
}
