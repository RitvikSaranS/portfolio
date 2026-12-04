import type { PostDetail, PostSummary } from '@portfolio/shared';
import type { Post } from '../generated/prisma/client.js';
import { toIso } from '../common/utils/dates.js';
import { readingMinutes } from './reading-time.js';

export function toPostSummary(post: Post): PostSummary {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    tags: post.tags,
    readingMinutes: readingMinutes(post.content),
    publishedAt: toIso(post.publishedAt),
  };
}

export function toPostDetail(post: Post): PostDetail {
  return {
    ...toPostSummary(post),
    content: post.content,
    canonicalUrl: post.canonicalUrl,
    mediumUrl: post.mediumUrl,
    hashnodeUrl: post.hashnodeUrl,
    updatedAt: post.updatedAt.toISOString(),
  };
}
