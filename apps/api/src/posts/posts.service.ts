import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  deriveState,
  seriesError,
  type AdminListPostsQuery,
  type AdminPost,
  type AdminPostSummary,
  type AiSummary,
  type CreatePostInput,
  type ListPostsQuery,
  type Paginated,
  type PostDetail,
  type PostSummary,
  type PublishAction,
  type UpdatePostInput,
} from '@portfolio/shared';
import type { Prisma } from '../generated/prisma/client.js';
import { CategoriesService } from '../categories/categories.service.js';
import { LaunchService } from '../launch/launch.service.js';
import { applyPublishActionOrThrow } from '../common/publishing/apply-action.js';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import { coverOnCreate, coverOnUpdate } from '../media/cover.js';
import { MediaService } from '../media/media.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import {
  toAdminPost,
  toAdminPostSummary,
  toPostDetail,
  toPostSeries,
  toPostSummary,
} from './posts.mapper.js';
import { PostsRepository } from './posts.repository.js';

@Injectable()
export class PostsService {
  constructor(
    private readonly posts: PostsRepository,
    private readonly categories: CategoriesService,
    private readonly projects: ProjectsService,
    private readonly media: MediaService,
    private readonly launch: LaunchService,
  ) {}

  // ---- Public (live only) ----

  async listLive(query: ListPostsQuery): Promise<Paginated<PostSummary>> {
    const [items, total] = await this.posts.findLive(
      { tech: query.tech, q: query.q, projectSlug: query.project },
      toSkipTake(query),
      new Date(),
    );
    return paginate(items.map(toPostSummary), total, query);
  }

  async getLiveBySlug(slug: string): Promise<PostDetail> {
    const now = new Date();
    const post = await this.posts.findLiveBySlug(slug, now);
    if (!post) throw new NotFoundException(`Post "${slug}" not found`);
    const series = post.projectId ? await this.posts.findLiveSeries(post.projectId, now) : null;
    return toPostDetail(post, toPostSeries(post.id, series));
  }

  async getLiveAiSummary(slug: string): Promise<AiSummary> {
    const post = await this.posts.findLiveBySlug(slug, new Date());
    if (!post?.aiSummary) throw new NotFoundException('No AI summary for this post');
    return { summary: post.aiSummary, updatedAt: post.updatedAt.toISOString() };
  }

  // ---- Admin (every state) ----

  async listForAdmin(query: AdminListPostsQuery): Promise<Paginated<AdminPostSummary>> {
    const now = new Date();
    const [items, total] = await this.posts.findForAdmin(
      { state: query.state, q: query.q },
      toSkipTake(query),
      now,
    );
    return paginate(
      items.map((item) => toAdminPostSummary(item, now)),
      total,
      query,
    );
  }

  async getForAdmin(id: number): Promise<AdminPost> {
    const post = await this.posts.findByIdForAdmin(id);
    if (!post) throw new NotFoundException('Post not found');
    return toAdminPost(post, new Date());
  }

  async create(input: CreatePostInput): Promise<AdminPost> {
    await this.assertRelations(input.categoryIds, input.projectId, input.coverImageId);
    const { categoryIds, projectId, coverImageId, ...fields } = input;
    const id = await this.posts.create({
      ...fields,
      categories: { connect: categoryIds.map((categoryId) => ({ id: categoryId })) },
      coverImage: coverOnCreate(coverImageId),
      ...(projectId ? { project: { connect: { id: projectId } } } : {}),
    });
    return this.getForAdmin(id);
  }

  async update(id: number, input: UpdatePostInput): Promise<AdminPost> {
    const existing = await this.posts.findByIdForAdmin(id);
    if (!existing) throw new NotFoundException('Post not found');

    const projectId = input.projectId === undefined ? existing.projectId : input.projectId;
    // Leaving a project clears the part number unless a new one is sent.
    const seriesOrder =
      input.seriesOrder !== undefined
        ? input.seriesOrder
        : projectId === null
          ? null
          : existing.seriesOrder;
    const error = seriesError(projectId, seriesOrder);
    if (error) throw new BadRequestException(error);
    await this.assertRelations(input.categoryIds, input.projectId, input.coverImageId);

    const { categoryIds, projectId: _projectId, coverImageId, ...fields } = input;
    const data: Prisma.PostUpdateInput = {
      ...fields,
      seriesOrder,
      ...(categoryIds && {
        categories: { set: categoryIds.map((categoryId) => ({ id: categoryId })) },
      }),
      coverImage: coverOnUpdate(coverImageId),
      ...(input.projectId !== undefined && {
        project: input.projectId ? { connect: { id: input.projectId } } : { disconnect: true },
      }),
    };
    const slugChanged = input.slug !== undefined && input.slug !== existing.slug;
    const isLive = deriveState(existing.status, existing.publishedAt, new Date()) === 'live';
    await this.posts.update(id, data, slugChanged && isLive ? existing.slug : undefined);
    return this.getForAdmin(id);
  }

  async changeVisibility(id: number, action: PublishAction): Promise<AdminPost> {
    const existing = await this.posts.findByIdForAdmin(id);
    if (!existing) throw new NotFoundException('Post not found');
    const next = applyPublishActionOrThrow(existing, action, new Date());
    await this.posts.update(id, next);
    // Publishing now: run the go-live steps immediately instead of within the minute.
    if (action.action === 'publish') await this.launch.launchDue();
    return this.getForAdmin(id);
  }

  async remove(id: number): Promise<void> {
    if (!(await this.posts.findByIdForAdmin(id))) throw new NotFoundException('Post not found');
    await this.posts.delete(id);
  }

  // ---- Preview links ----

  /** The saved version in any state, as the public page would show it. */
  async getPreview(id: number): Promise<{ detail: PostDetail; previewVersion: number } | null> {
    const post = await this.posts.findByIdWithCategories(id);
    if (!post) return null;
    const series = post.projectId
      ? await this.posts.findLiveSeries(post.projectId, new Date())
      : null;
    return {
      detail: toPostDetail(post, toPostSeries(post.id, series)),
      previewVersion: post.previewVersion,
    };
  }

  async revokePreviews(id: number): Promise<void> {
    if (!(await this.posts.findByIdForAdmin(id))) throw new NotFoundException('Post not found');
    await this.posts.bumpPreviewVersion(id);
  }

  private async assertRelations(
    categoryIds: number[] | undefined,
    projectId: number | null | undefined,
    coverImageId: number | null | undefined,
  ): Promise<void> {
    await this.categories.assertExist(categoryIds);
    await this.media.assertCover(coverImageId);
    if (projectId && !(await this.projects.exists(projectId))) {
      throw new BadRequestException('The selected project does not exist');
    }
  }
}
