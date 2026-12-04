import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  createPostSchema,
  listPostsQuerySchema,
  slugSchema,
  updatePostSchema,
  type CreatePostInput,
  type ListPostsQuery,
  type Paginated,
  type PostDetail,
  type PostSummary,
  type UpdatePostInput,
} from '@portfolio/shared';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { PostsService } from './posts.service.js';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  list(
    @Query({ schema: listPostsQuerySchema }) query: ListPostsQuery,
  ): Promise<Paginated<PostSummary>> {
    return this.postsService.listPublished(query);
  }

  @Get(':slug')
  get(@Param('slug', { schema: slugSchema }) slug: string): Promise<PostDetail> {
    return this.postsService.getPublishedBySlug(slug);
  }

  @Post()
  @AdminOnly()
  create(@Body({ schema: createPostSchema }) input: CreatePostInput): Promise<PostDetail> {
    return this.postsService.create(input);
  }

  @Patch(':slug')
  @AdminOnly()
  update(
    @Param('slug', { schema: slugSchema }) slug: string,
    @Body({ schema: updatePostSchema }) input: UpdatePostInput,
  ): Promise<PostDetail> {
    return this.postsService.update(slug, input);
  }

  @Delete(':slug')
  @AdminOnly()
  @HttpCode(204)
  remove(@Param('slug', { schema: slugSchema }) slug: string): Promise<void> {
    return this.postsService.remove(slug);
  }
}
