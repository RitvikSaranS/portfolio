import {
  deriveState,
  type AdminPost,
  type AdminPostSummary,
  type PostDetail,
  type PostSeries,
  type PostSummary,
} from '@portfolio/shared';
import type { Post } from '../generated/prisma/client.js';
import { toCategoryRef } from '../categories/categories.mapper.js';
import { toIso } from '../common/utils/dates.js';
import { toCoverImage } from '../media/media.mapper.js';
import type { PostWithAdminRelations, PostWithCategories } from './posts.repository.js';
import { readingMinutes } from './reading-time.js';

export function toPostSummary(post: PostWithCategories): PostSummary {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    categories: post.categories.map(toCategoryRef),
    readingMinutes: readingMinutes(post.content),
    coverImage: toCoverImage(post.coverImage),
    publishedAt: toIso(post.publishedAt),
  };
}

/** "Part N of M" with neighbours, from the live series in part order. */
export function toPostSeries(
  postId: number,
  series: { project: { slug: string; title: string }; posts: Post[] } | null,
): PostSeries | null {
  if (!series) return null;
  const index = series.posts.findIndex((post) => post.id === postId);
  if (index === -1) return null;
  const ref = (post: Post | undefined) => (post ? { slug: post.slug, title: post.title } : null);
  return {
    project: series.project,
    part: index + 1,
    total: series.posts.length,
    previous: ref(series.posts[index - 1]),
    next: ref(series.posts[index + 1]),
  };
}

export function toPostDetail(post: PostWithCategories, series: PostSeries | null): PostDetail {
  return {
    ...toPostSummary(post),
    content: post.content,
    hasAiSummary: Boolean(post.aiSummary),
    series,
    canonicalUrl: post.canonicalUrl,
    mediumUrl: post.mediumUrl,
    hashnodeUrl: post.hashnodeUrl,
    updatedAt: post.updatedAt.toISOString(),
  };
}

export function toAdminPostSummary(post: PostWithAdminRelations, now: Date): AdminPostSummary {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    state: deriveState(post.status, post.publishedAt, now),
    publishedAt: toIso(post.publishedAt),
    updatedAt: post.updatedAt.toISOString(),
    project: post.project,
    seriesOrder: post.seriesOrder,
  };
}

export function toAdminPost(post: PostWithAdminRelations, now: Date): AdminPost {
  return {
    ...toAdminPostSummary(post, now),
    excerpt: post.excerpt,
    content: post.content,
    aiSummary: post.aiSummary,
    categoryIds: post.categories.map((category) => category.id),
    projectId: post.projectId,
    canonicalUrl: post.canonicalUrl,
    mediumUrl: post.mediumUrl,
    hashnodeUrl: post.hashnodeUrl,
    coverImageId: post.coverImageId,
    coverImage: toCoverImage(post.coverImage),
    notifySubscribers: post.notifySubscribers,
    launchedAt: toIso(post.launchedAt),
    previewVersion: post.previewVersion,
  };
}
