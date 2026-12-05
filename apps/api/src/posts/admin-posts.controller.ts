import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  adminListPostsQuerySchema,
  createPostSchema,
  idSchema,
  publishActionSchema,
  updatePostSchema,
  type AdminListPostsQuery,
  type AdminPost,
  type AdminPostSummary,
  type CreatePostInput,
  type Paginated,
  type PublishAction,
  type UpdatePostInput,
} from '@portfolio/shared';
import type { Request } from 'express';
import { Audited } from '../audit/audited.decorator.js';
import { VISIBILITY_AUDIT } from '../common/publishing/apply-action.js';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { PostsService } from './posts.service.js';

/** Admin: every state, addressed by id (slugs are editable). */
@Controller('admin/posts')
@AdminOnly()
export class AdminPostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  list(
    @Query({ schema: adminListPostsQuerySchema }) query: AdminListPostsQuery,
  ): Promise<Paginated<AdminPostSummary>> {
    return this.postsService.listForAdmin(query);
  }

  @Get(':id')
  get(@Param('id', { schema: idSchema }) id: number): Promise<AdminPost> {
    return this.postsService.getForAdmin(id);
  }

  @Post()
  @Audited({ entity: 'post', action: 'CREATE' })
  create(@Body({ schema: createPostSchema }) input: CreatePostInput): Promise<AdminPost> {
    return this.postsService.create(input);
  }

  @Patch(':id')
  @Audited({ entity: 'post', action: 'UPDATE' })
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updatePostSchema }) input: UpdatePostInput,
  ): Promise<AdminPost> {
    return this.postsService.update(id, input);
  }

  /** Save as draft, publish now, or schedule. */
  @Post(':id/visibility')
  @HttpCode(200)
  @Audited({
    entity: 'post',
    action: (request: Request) => VISIBILITY_AUDIT[(request.body as PublishAction).action],
  })
  changeVisibility(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: publishActionSchema }) action: PublishAction,
  ): Promise<AdminPost> {
    return this.postsService.changeVisibility(id, action);
  }

  @Delete(':id')
  @Audited({ entity: 'post', action: 'DELETE' })
  @HttpCode(204)
  remove(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    return this.postsService.remove(id);
  }
}
