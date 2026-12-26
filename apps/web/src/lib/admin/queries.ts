import 'server-only';
import type {
  AdminCategory,
  AdminPostSummary,
  AdminProjectSummary,
  ContentState,
  MediaItem,
  Milestone,
  Paginated,
  ViewStats,
} from '@portfolio/shared';
import { adminFetch } from './api';

/** Reads for the admin screens. Never cached: the admin always sees the latest state. */

export interface ListParams {
  state?: string;
  q?: string;
  page?: string;
}

const STATES = new Set(['draft', 'scheduled', 'live']);

export function listQuery(params: ListParams, limit = 20): string {
  const query = new URLSearchParams({ limit: String(limit), page: params.page ?? '1' });
  if (params.state && STATES.has(params.state)) query.set('state', params.state);
  if (params.q) query.set('q', params.q);
  return query.toString();
}

export function getAdminProjects(params: ListParams, limit?: number) {
  return adminFetch<Paginated<AdminProjectSummary>>(`/admin/projects?${listQuery(params, limit)}`);
}

export function getAdminPosts(params: ListParams, limit?: number) {
  return adminFetch<Paginated<AdminPostSummary>>(`/admin/posts?${listQuery(params, limit)}`);
}

export function getAdminCategories() {
  return adminFetch<AdminCategory[]>('/admin/categories');
}

/** Every uploaded image or resume, newest first (the API pages at 50). */
export async function getAllMedia(kind: 'IMAGE' | 'RESUME'): Promise<MediaItem[]> {
  const items: MediaItem[] = [];
  for (let page = 1; ; page++) {
    const result = await adminFetch<Paginated<MediaItem>>(
      `/admin/media?kind=${kind}&limit=50&page=${page}`,
    );
    items.push(...result.items);
    if (page >= result.totalPages) return items;
  }
}

/** Counts per state, for the dashboard. */
export async function countByState(
  get: (params: ListParams, limit?: number) => Promise<Paginated<unknown>>,
): Promise<Record<ContentState, number>> {
  const [draft, scheduled, live] = await Promise.all(
    (['draft', 'scheduled', 'live'] as const).map((state) => get({ state }, 1)),
  );
  return { draft: draft.total, scheduled: scheduled.total, live: live.total };
}

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function getAdminMilestones() {
  return adminFetch<Milestone[]>('/admin/milestones');
}

export function getAdminViews(days: number) {
  return adminFetch<ViewStats>(`/admin/views?days=${days}`);
}
