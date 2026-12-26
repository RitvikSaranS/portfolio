import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { cacheTags } from '@portfolio/shared';
import type {
  CategoryWithCounts,
  Milestone,
  Paginated,
  PostDetail,
  PostSummary,
  ProjectDetail,
  ProjectSummary,
  ProjectTypeCounts,
  RedirectEntity,
  ResumeInfo,
  SlugRedirectTarget,
} from '@portfolio/shared';
import { apiGet } from './api-client';

/**
 * The only place the web app reads content. Every function is cached and tagged:
 * saving in the admin refreshes the tags immediately, and cacheLife('minutes')
 * is the safety net.
 */

/** Cache tags, shared with the code that refreshes them (admin actions and the API). */
const tags = cacheTags;

const LIST_LIMIT = 50;

export interface ProjectQuery {
  type?: 'professional' | 'personal';
  tech?: string[];
  q?: string;
  featured?: boolean;
  limit?: number;
}

export async function getProjects(query: ProjectQuery = {}): Promise<Paginated<ProjectSummary>> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.projects);
  const params = new URLSearchParams({ limit: String(query.limit ?? LIST_LIMIT) });
  if (query.type) params.set('type', query.type);
  if (query.tech?.length) params.set('tech', query.tech.join(','));
  if (query.q) params.set('q', query.q);
  if (query.featured !== undefined) params.set('featured', String(query.featured));
  return (await apiGet<Paginated<ProjectSummary>>(`/projects?${params}`)) ?? emptyPage();
}

export async function getProjectCounts(): Promise<ProjectTypeCounts> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.projects);
  return (
    (await apiGet<ProjectTypeCounts>('/projects/counts')) ?? {
      all: 0,
      professional: 0,
      personal: 0,
    }
  );
}

export async function getProject(slug: string): Promise<ProjectDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.projects, tags.project(slug), tags.posts);
  return apiGet<ProjectDetail>(`/projects/${encodeURIComponent(slug)}`);
}

export interface PostQuery {
  tech?: string[];
  q?: string;
  project?: string;
  limit?: number;
}

export async function getPosts(query: PostQuery = {}): Promise<Paginated<PostSummary>> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.posts);
  const params = new URLSearchParams({ limit: String(query.limit ?? LIST_LIMIT) });
  if (query.tech?.length) params.set('tech', query.tech.join(','));
  if (query.q) params.set('q', query.q);
  if (query.project) params.set('project', query.project);
  return (await apiGet<Paginated<PostSummary>>(`/posts?${params}`)) ?? emptyPage();
}

export async function getPost(slug: string): Promise<PostDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.posts, tags.post(slug), tags.projects);
  return apiGet<PostDetail>(`/posts/${encodeURIComponent(slug)}`);
}

/** Technologies with at least one live project or post. */
export async function getCategories(): Promise<CategoryWithCounts[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.categories, tags.projects, tags.posts);
  return (await apiGet<CategoryWithCounts[]>('/categories')) ?? [];
}

/** The current slug for an old one, after a rename. */
export async function getRedirect(entity: RedirectEntity, slug: string): Promise<string | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.redirects, tags.projects, tags.posts);
  const target = await apiGet<SlugRedirectTarget>(
    `/redirects/${entity}/${encodeURIComponent(slug)}`,
  );
  return target?.slug ?? null;
}

/** Whether a resume has been uploaded (the header shows a Resume button if so). */
export async function getResumeInfo(): Promise<ResumeInfo> {
  'use cache';
  cacheLife('hours');
  cacheTag(tags.resume);
  return (await apiGet<ResumeInfo>('/resume/info')) ?? { available: false, updatedAt: null };
}

/** Dated milestones for the Journey page, newest first. */
export async function getMilestones(): Promise<Milestone[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(tags.milestones);
  return (await apiGet<Milestone[]>('/milestones')) ?? [];
}

function emptyPage<T>(): Paginated<T> {
  return { items: [], page: 1, limit: LIST_LIMIT, total: 0, totalPages: 1 };
}
