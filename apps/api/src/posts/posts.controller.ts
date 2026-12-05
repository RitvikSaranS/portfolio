import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  listPostsQuerySchema,
  slugSchema,
  type AiSummary,
  type ListPostsQuery,
  type Paginated,
  type PostDetail,
  type PostSummary,
} from '@portfolio/shared';
import { PostsService } from './posts.service.js';

/** Public, read-only. Only live posts are ever returned. */
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  list(
    @Query({ schema: listPostsQuerySchema }) query: ListPostsQuery,
  ): Promise<Paginated<PostSummary>> {
    return this.postsService.listLive(query);
  }

  @Get(':slug')
  get(@Param('slug', { schema: slugSchema }) slug: string): Promise<PostDetail> {
    return this.postsService.getLiveBySlug(slug);
  }

  @Get(':slug/ai-summary')
  aiSummary(@Param('slug', { schema: slugSchema }) slug: string): Promise<AiSummary> {
    return this.postsService.getLiveAiSummary(slug);
  }
}
