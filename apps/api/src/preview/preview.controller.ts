import { Controller, Get, Header, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  idSchema,
  previewEntitySchema,
  previewQuerySchema,
  type PreviewContent,
  type PreviewEntity,
  type PreviewLink,
} from '@portfolio/shared';
import { Audited } from '../audit/audited.decorator.js';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { PreviewService } from './preview.service.js';

/** Public: what a preview link shows. Never cached. */
@Controller('preview')
export class PreviewController {
  constructor(private readonly previewService: PreviewService) {}

  @Get(':entity/:id')
  @Header('Cache-Control', 'no-store')
  @Header('X-Robots-Tag', 'noindex')
  get(
    @Param('entity', { schema: previewEntitySchema }) entity: PreviewEntity,
    @Param('id', { schema: idSchema }) id: number,
    @Query({ schema: previewQuerySchema }) query: { token: string },
  ): Promise<PreviewContent> {
    return this.previewService.getContent(entity, id, query.token);
  }
}

/** Admin: create and revoke preview links for a project or post. */
@Controller('admin')
@AdminOnly()
export class AdminPreviewController {
  constructor(private readonly previewService: PreviewService) {}

  @Post('projects/:id/preview-link')
  @Audited({ entity: 'project', action: 'PREVIEW_LINK_CREATED' })
  projectLink(@Param('id', { schema: idSchema }) id: number): Promise<PreviewLink> {
    return this.previewService.createLink('project', id);
  }

  @Post('projects/:id/preview-link/revoke')
  @HttpCode(204)
  @Audited({ entity: 'project', action: 'PREVIEW_LINKS_REVOKED' })
  revokeProject(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    return this.previewService.revokeLinks('project', id);
  }

  @Post('posts/:id/preview-link')
  @Audited({ entity: 'post', action: 'PREVIEW_LINK_CREATED' })
  postLink(@Param('id', { schema: idSchema }) id: number): Promise<PreviewLink> {
    return this.previewService.createLink('post', id);
  }

  @Post('posts/:id/preview-link/revoke')
  @HttpCode(204)
  @Audited({ entity: 'post', action: 'PREVIEW_LINKS_REVOKED' })
  revokePost(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    return this.previewService.revokeLinks('post', id);
  }
}
