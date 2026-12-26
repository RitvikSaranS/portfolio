'use server';

import { updateTag } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  cacheTags,
  type AdminCategory,
  type AdminPost,
  type AdminProject,
  type ChangePasswordInput,
  type CreateCategoryInput,
  type CreateMilestoneInput,
  type DeletedProject,
  type MediaItem,
  type Milestone,
  type PresignedUpload,
  type PreviewLink,
  type PublishAction,
  type TestEmailResult,
  type UpdateCategoryInput,
  type UpdateMilestoneInput,
  type UploadRequest,
} from '@portfolio/shared';
import { AdminApiError, SESSION_COOKIES, adminFetch } from './api';

/**
 * Server Actions for the admin. Each calls the API as the signed-in admin and,
 * after a change, refreshes the website's cached pages immediately (updateTag).
 */

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(call: () => Promise<T>, tags: string[] = []): Promise<ActionResult<T>> {
  try {
    const data = await call();
    for (const tag of tags) updateTag(tag);
    return { ok: true, data };
  } catch (error) {
    // Only API errors are shown; redirects (expired session) and bugs propagate.
    if (error instanceof AdminApiError) return { ok: false, error: error.message };
    throw error;
  }
}

/** Content lists, pages, technology counts and redirects all change together. */
const CONTENT_TAGS = [
  cacheTags.projects,
  cacheTags.posts,
  cacheTags.categories,
  cacheTags.redirects,
];

// ---- Projects and posts ----

type Entity = 'projects' | 'posts';
type EntityRecord<E extends Entity> = E extends 'projects' ? AdminProject : AdminPost;

export async function saveContent<E extends Entity>(
  entity: E,
  id: number | null,
  input: Record<string, unknown>,
): Promise<ActionResult<EntityRecord<E>>> {
  return run(
    () =>
      adminFetch<EntityRecord<E>>(id ? `/admin/${entity}/${id}` : `/admin/${entity}`, {
        method: id ? 'PATCH' : 'POST',
        body: input,
      }),
    CONTENT_TAGS,
  );
}

export async function changeVisibility<E extends Entity>(
  entity: E,
  id: number,
  action: PublishAction,
): Promise<ActionResult<EntityRecord<E>>> {
  return run(
    () =>
      adminFetch<EntityRecord<E>>(`/admin/${entity}/${id}/visibility`, {
        method: 'POST',
        body: action,
      }),
    CONTENT_TAGS,
  );
}

export async function deleteContent(entity: Entity, id: number): Promise<ActionResult<unknown>> {
  return run(
    () => adminFetch<DeletedProject | undefined>(`/admin/${entity}/${id}`, { method: 'DELETE' }),
    CONTENT_TAGS,
  );
}

export async function createPreviewLink(
  entity: Entity,
  id: number,
): Promise<ActionResult<PreviewLink>> {
  return run(() =>
    adminFetch<PreviewLink>(`/admin/${entity}/${id}/preview-link`, { method: 'POST' }),
  );
}

export async function revokePreviewLinks(entity: Entity, id: number): Promise<ActionResult> {
  return run(async () => {
    await adminFetch(`/admin/${entity}/${id}/preview-link/revoke`, { method: 'POST' });
    return undefined;
  });
}

export async function sendTestEmail(
  entity: Entity,
  id: number,
): Promise<ActionResult<TestEmailResult>> {
  return run(() =>
    adminFetch<TestEmailResult>(`/admin/${entity}/${id}/test-email`, { method: 'POST' }),
  );
}

// ---- Categories ----

export async function createCategory(
  input: CreateCategoryInput,
): Promise<ActionResult<AdminCategory>> {
  return run(
    () => adminFetch<AdminCategory>('/admin/categories', { method: 'POST', body: input }),
    CONTENT_TAGS,
  );
}

export async function updateCategory(
  id: number,
  input: UpdateCategoryInput,
): Promise<ActionResult<AdminCategory>> {
  return run(
    () => adminFetch<AdminCategory>(`/admin/categories/${id}`, { method: 'PATCH', body: input }),
    CONTENT_TAGS,
  );
}

export async function deleteCategory(id: number): Promise<ActionResult<unknown>> {
  return run(() => adminFetch(`/admin/categories/${id}`, { method: 'DELETE' }), CONTENT_TAGS);
}

export async function createMilestone(
  input: CreateMilestoneInput,
): Promise<ActionResult<Milestone>> {
  return run(
    () => adminFetch<Milestone>('/admin/milestones', { method: 'POST', body: input }),
    [cacheTags.milestones],
  );
}

export async function updateMilestone(
  id: number,
  input: UpdateMilestoneInput,
): Promise<ActionResult<Milestone>> {
  return run(
    () => adminFetch<Milestone>(`/admin/milestones/${id}`, { method: 'PATCH', body: input }),
    [cacheTags.milestones],
  );
}

export async function deleteMilestone(id: number): Promise<ActionResult<unknown>> {
  return run(
    () => adminFetch(`/admin/milestones/${id}`, { method: 'DELETE' }),
    [cacheTags.milestones],
  );
}

export async function mergeCategory(id: number, intoId: number): Promise<ActionResult<unknown>> {
  return run(
    () => adminFetch(`/admin/categories/${id}/merge`, { method: 'POST', body: { intoId } }),
    CONTENT_TAGS,
  );
}

// ---- Media ----

export async function requestUpload(input: UploadRequest): Promise<ActionResult<PresignedUpload>> {
  return run(() =>
    adminFetch<PresignedUpload>('/admin/media/uploads', { method: 'POST', body: input }),
  );
}

export async function completeUpload(id: number): Promise<ActionResult<MediaItem>> {
  const result = await run(() =>
    adminFetch<MediaItem>(`/admin/media/${id}/complete`, { method: 'POST' }),
  );
  if (result.ok && result.data.kind === 'RESUME') updateTag(cacheTags.resume);
  return result;
}

export async function updateMediaAlt(id: number, alt: string): Promise<ActionResult<MediaItem>> {
  return run(
    () => adminFetch<MediaItem>(`/admin/media/${id}`, { method: 'PATCH', body: { alt } }),
    CONTENT_TAGS,
  );
}

export async function deleteMedia(id: number): Promise<ActionResult> {
  return run(async () => {
    await adminFetch(`/admin/media/${id}`, { method: 'DELETE' });
    return undefined;
  }, [...CONTENT_TAGS, cacheTags.resume]);
}

// ---- Subscribers ----

export async function deleteSubscriber(id: number): Promise<ActionResult> {
  return run(async () => {
    await adminFetch(`/admin/subscribers/${id}`, { method: 'DELETE' });
    return undefined;
  });
}

// ---- Account and security ----

export async function changePassword(input: ChangePasswordInput): Promise<ActionResult> {
  return run(async () => {
    await adminFetch('/auth/password', { method: 'POST', body: input });
    return undefined;
  });
}

export async function revokeSession(id: string): Promise<ActionResult> {
  return run(async () => {
    await adminFetch(`/auth/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return undefined;
  });
}

export async function signOut(everywhere = false): Promise<void> {
  await adminFetch(everywhere ? '/auth/logout-all' : '/auth/logout', { method: 'POST' }).catch(
    () => undefined,
  );
  // The API cleared the cookie in its reply to this server; clear it in the browser too.
  const jar = await cookies();
  for (const name of SESSION_COOKIES) jar.delete(name);
  redirect('/admin/login');
}
