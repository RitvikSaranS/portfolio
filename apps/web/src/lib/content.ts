import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import type {
  Paginated,
  PostDetail,
  PostSummary,
  Profile,
  ProjectDetail,
  ProjectSummary,
} from '@portfolio/shared';
import { apiGet } from './api-client';

/**
 * The only place the web app reads content. Every function is cached and
 * refreshed in the background every few minutes, so pages stay fast while new
 * content shows up without a redeploy.
 */

const LIST_LIMIT = 50;

export async function getProfile(): Promise<Profile | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('profile');
  return apiGet<Profile>('/profile');
}

export async function getProjects(options: { featured?: boolean; limit?: number } = {}) {
  'use cache';
  cacheLife('minutes');
  cacheTag('projects');
  const params = new URLSearchParams({ limit: String(options.limit ?? LIST_LIMIT) });
  if (options.featured !== undefined) params.set('featured', String(options.featured));
  const page = await apiGet<Paginated<ProjectSummary>>(`/projects?${params}`);
  return page?.items ?? [];
}

export async function getProject(slug: string): Promise<ProjectDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('projects', `project:${slug}`);
  return apiGet<ProjectDetail>(`/projects/${encodeURIComponent(slug)}`);
}

export async function getPosts(options: { tech?: string; limit?: number } = {}) {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');
  const params = new URLSearchParams({ limit: String(options.limit ?? LIST_LIMIT) });
  if (options.tech) params.set('tech', options.tech);
  const page = await apiGet<Paginated<PostSummary>>(`/posts?${params}`);
  return page?.items ?? [];
}

export async function getPost(slug: string): Promise<PostDetail | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts', `post:${slug}`);
  return apiGet<PostDetail>(`/posts/${encodeURIComponent(slug)}`);
}
