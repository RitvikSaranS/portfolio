import { Controller, Get, Header, NotFoundException, Param, Redirect } from '@nestjs/common';
import type { ResumeInfo } from '@portfolio/shared';
import { MediaService } from './media.service.js';

/** Public. Stable URLs that redirect to fresh, short-lived presigned S3 URLs (spec 001, 8.4). */
@Controller()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get('media/*key')
  @Redirect()
  @Header('Cache-Control', 'public, max-age=600')
  async media(@Param('key') key: string | string[]): Promise<{ url: string; statusCode: number }> {
    const url = await this.mediaService.downloadUrl(Array.isArray(key) ? key.join('/') : key);
    if (!url) throw new NotFoundException('File not found');
    return { url, statusCode: 302 };
  }

  @Get('resume')
  @Redirect()
  @Header('Cache-Control', 'no-store')
  async resume(): Promise<{ url: string; statusCode: number }> {
    const url = await this.mediaService.resumeUrl();
    if (!url) throw new NotFoundException('No resume uploaded yet');
    return { url, statusCode: 302 };
  }

  @Get('resume/info')
  resumeInfo(): Promise<ResumeInfo> {
    return this.mediaService.resumeInfo();
  }
}
