import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreatePostInput,
  ListPostsQuery,
  Paginated,
  PostDetail,
  PostSummary,
  UpdatePostInput,
} from '@portfolio/shared';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import { toPostDetail, toPostSummary } from './posts.mapper.js';
import { PostsRepository } from './posts.repository.js';

@Injectable()
export class PostsService {
  constructor(private readonly posts: PostsRepository) {}

  async listPublished(query: ListPostsQuery): Promise<Paginated<PostSummary>> {
    const [items, total] = await this.posts.findPublished({ tag: query.tag }, toSkipTake(query));
    return paginate(items.map(toPostSummary), total, query);
  }

  async getPublishedBySlug(slug: string): Promise<PostDetail> {
    const post = await this.posts.findPublishedBySlug(slug);
    if (!post) {
      throw new NotFoundException(`Post "${slug}" not found`);
    }
    return toPostDetail(post);
  }

  async create(input: CreatePostInput): Promise<PostDetail> {
    const publishedAt = resolvePublishedAt(input.status, input.publishedAt, null);
    return toPostDetail(await this.posts.create({ ...input, publishedAt }));
  }

  async update(slug: string, input: UpdatePostInput): Promise<PostDetail> {
    const existing = await this.posts.findBySlug(slug);
    if (!existing) {
      throw new NotFoundException(`Post "${slug}" not found`);
    }
    const status = input.status ?? existing.status;
    const publishedAt = resolvePublishedAt(status, input.publishedAt, existing.publishedAt);
    return toPostDetail(await this.posts.update(slug, { ...input, publishedAt }));
  }

  remove(slug: string): Promise<void> {
    return this.posts.delete(slug);
  }
}

/**
 * Publishing rule: an explicit date always wins; otherwise a published post
 * keeps its original date, and a newly published post is stamped "now".
 */
export function resolvePublishedAt(
  status: CreatePostInput['status'],
  requested: Date | undefined,
  current: Date | null,
): Date | null {
  if (requested) return requested;
  if (status !== 'PUBLISHED') return current;
  return current ?? new Date();
}
