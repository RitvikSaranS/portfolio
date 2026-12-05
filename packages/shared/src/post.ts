import { z } from 'zod';
import { AI_SUMMARY_MAX_LENGTH } from './ai-summary.js';
import type { CategoryRef } from './category.js';
import type { CoverImage } from './media.js';
import {
  optionalTextSchema,
  optionalUrlSchema,
  paginationQuerySchema,
  searchQuerySchema,
  slugSchema,
  techFilterSchema,
} from './common.js';
import { contentStateSchema, type ContentState } from './publishing.js';

/** Fields the admin editor sends. Visibility changes go through publishActionSchema. */
export const postFieldsSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(200),
  /** Short form: a TL;DR shown on cards, at the top of the post and in emails. */
  excerpt: z.string().trim().min(1).max(500),
  /** Long form: the full article in Markdown. */
  content: z.string().min(1),
  aiSummary: optionalTextSchema(AI_SUMMARY_MAX_LENGTH),
  coverImageId: z.number().int().positive().nullable().optional(),
  categoryIds: z.array(z.number().int().positive()).max(30),
  /** Series: the project this post belongs to, and its part number. */
  projectId: z.number().int().positive().nullable().optional(),
  seriesOrder: z.number().int().min(1).max(999).nullable().optional(),
  /** Where the post was first published, if not here (helps SEO with cross-posts). */
  canonicalUrl: optionalUrlSchema,
  mediumUrl: optionalUrlSchema,
  hashnodeUrl: optionalUrlSchema,
  notifySubscribers: z.boolean(),
});

/** A part number only makes sense inside a project. Checked on the merged record for updates. */
export function seriesError(projectId: number | null | undefined, seriesOrder?: number | null) {
  return seriesOrder != null && projectId == null ? 'A part number needs a project' : null;
}

/** Defaults apply only on create: a partial update must never reset fields it doesn't send. */
const postCreateFieldsSchema = postFieldsSchema.extend({
  categoryIds: postFieldsSchema.shape.categoryIds.default([]),
  notifySubscribers: postFieldsSchema.shape.notifySubscribers.default(true),
});

export const createPostSchema = postCreateFieldsSchema.superRefine((value, ctx) => {
  const error = seriesError(value.projectId, value.seriesOrder);
  if (error) ctx.addIssue({ code: 'custom', path: ['seriesOrder'], message: error });
});
export const updatePostSchema = postFieldsSchema.partial();

export const listPostsQuerySchema = paginationQuerySchema.extend({
  tech: techFilterSchema,
  q: searchQuerySchema,
  /** Project slug: only posts in that project's series. */
  project: slugSchema.optional(),
});

export const adminListPostsQuerySchema = paginationQuerySchema.extend({
  state: contentStateSchema.optional(),
  q: searchQuerySchema,
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;
export type AdminListPostsQuery = z.infer<typeof adminListPostsQuerySchema>;

export interface PostSummary {
  slug: string;
  title: string;
  excerpt: string;
  categories: CategoryRef[];
  coverImage: CoverImage | null;
  readingMinutes: number;
  publishedAt: string | null;
}

/** Where a post sits in its project's series. */
export interface PostSeries {
  project: { slug: string; title: string };
  part: number;
  total: number;
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

export interface PostDetail extends PostSummary {
  content: string;
  hasAiSummary: boolean;
  series: PostSeries | null;
  canonicalUrl: string | null;
  mediumUrl: string | null;
  hashnodeUrl: string | null;
  updatedAt: string;
}

/** Admin list row. */
export interface AdminPostSummary {
  id: number;
  slug: string;
  title: string;
  state: ContentState;
  publishedAt: string | null;
  updatedAt: string;
  project: { id: number; title: string } | null;
  seriesOrder: number | null;
}

/** Everything the admin editor needs. */
export interface AdminPost extends AdminPostSummary {
  excerpt: string;
  content: string;
  aiSummary: string | null;
  coverImageId: number | null;
  coverImage: CoverImage | null;
  previewVersion: number;
  categoryIds: number[];
  projectId: number | null;
  canonicalUrl: string | null;
  mediumUrl: string | null;
  hashnodeUrl: string | null;
  notifySubscribers: boolean;
  launchedAt: string | null;
}
