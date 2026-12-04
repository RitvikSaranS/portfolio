import { z } from 'zod';
import { paginationQuerySchema, slugSchema } from './common.js';

export const postStatusSchema = z.enum(['DRAFT', 'PUBLISHED']);
export type PostStatus = z.infer<typeof postStatusSchema>;

export const createPostSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(1).max(200),
  /** Short form: a TL;DR shown on cards and at the top of the post. */
  excerpt: z.string().trim().min(1).max(500),
  /** Long form: the full article in Markdown. */
  content: z.string().min(1),
  tags: z.array(z.string().trim().toLowerCase().min(1)).default([]),
  status: postStatusSchema.default('DRAFT'),
  /** Where the post was first published, if not here (helps SEO with cross-posts). */
  canonicalUrl: z.url().optional(),
  mediumUrl: z.url().optional(),
  hashnodeUrl: z.url().optional(),
  publishedAt: z.coerce.date().optional(),
});

export const updatePostSchema = createPostSchema.partial();

export const listPostsQuerySchema = paginationQuerySchema.extend({
  tag: z.string().trim().toLowerCase().optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

export interface PostSummary {
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  readingMinutes: number;
  publishedAt: string | null;
}

export interface PostDetail extends PostSummary {
  content: string;
  canonicalUrl: string | null;
  mediumUrl: string | null;
  hashnodeUrl: string | null;
  updatedAt: string;
}
