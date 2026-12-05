import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  idSchema,
  listMediaQuerySchema,
  updateMediaSchema,
  uploadRequestSchema,
  type ListMediaQuery,
  type MediaItem,
  type Paginated,
  type PresignedUpload,
  type UpdateMediaInput,
  type UploadRequest,
} from '@portfolio/shared';
import type { Request } from 'express';
import { Audited } from '../audit/audited.decorator.js';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { MediaService } from './media.service.js';

/** Admin: uploads go straight from the browser to S3 (spec 001, 8.2). */
@Controller('admin/media')
@AdminOnly()
export class AdminMediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('uploads')
  requestUpload(
    @Body({ schema: uploadRequestSchema }) input: UploadRequest,
  ): Promise<PresignedUpload> {
    return this.mediaService.requestUpload(input);
  }

  @Post(':id/complete')
  @HttpCode(200)
  @Audited({
    entity: 'media',
    action: (_request: Request, result: unknown) =>
      (result as MediaItem).kind === 'RESUME' ? 'RESUME_REPLACED' : 'MEDIA_UPLOADED',
  })
  complete(@Param('id', { schema: idSchema }) id: number): Promise<MediaItem> {
    return this.mediaService.completeUpload(id);
  }

  @Get()
  list(
    @Query({ schema: listMediaQuerySchema }) query: ListMediaQuery,
  ): Promise<Paginated<MediaItem>> {
    return this.mediaService.list(query);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateMediaSchema }) input: UpdateMediaInput,
  ): Promise<MediaItem> {
    return this.mediaService.updateAlt(id, input.alt);
  }

  @Delete(':id')
  @HttpCode(204)
  @Audited({ entity: 'media', action: 'MEDIA_DELETED' })
  async remove(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    await this.mediaService.remove(id);
  }
}
