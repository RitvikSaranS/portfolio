import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  MEDIA_RULES,
  type ListMediaQuery,
  type MediaItem,
  type Paginated,
  type PresignedUpload,
  type ResumeInfo,
  type UploadRequest,
} from '@portfolio/shared';
import { randomUUID } from 'node:crypto';
import type { Env } from '../config/env.js';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import { mediaPath, toMediaItem } from './media.mapper.js';
import { MediaRepository } from './media.repository.js';
import { MediaStorage } from './media.storage.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Keys the server generates (never taken from a filename). */
export const MEDIA_KEY_PATTERN =
  /^(?:images\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.(?:webp|jpg|png|gif)|resumes\/[0-9a-f-]{36}\.pdf)$/;

export function newMediaKey(kind: 'IMAGE' | 'RESUME', extension: string, now: Date): string {
  if (kind === 'RESUME') return `resumes/${randomUUID()}.${extension}`;
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `images/${now.getUTCFullYear()}/${month}/${randomUUID()}.${extension}`;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly resumeFilename: string;
  private readonly jobsEnabled: boolean;

  constructor(
    private readonly media: MediaRepository,
    private readonly storage: MediaStorage,
    config: ConfigService<Env, true>,
  ) {
    this.resumeFilename = config.get('RESUME_FILENAME', { infer: true });
    this.jobsEnabled = config.get('JOBS_ENABLED', { infer: true });
  }

  /** Step 1: validate, record a PENDING upload, and return a presigned POST for it. */
  async requestUpload(input: UploadRequest): Promise<PresignedUpload> {
    const rules = MEDIA_RULES[input.kind];
    const extension = rules.types[input.contentType];
    if (!extension) {
      throw new UnsupportedMediaTypeException(
        `Allowed types: ${Object.keys(rules.types).join(', ')}`,
      );
    }
    if (input.sizeBytes > rules.maxBytes) {
      throw new PayloadTooLargeException(`The limit is ${rules.maxBytes / 1024 / 1024} MB`);
    }

    const key = newMediaKey(input.kind, extension, new Date());
    const media = await this.media.create({
      kind: input.kind,
      key,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      width: input.width,
      height: input.height,
      alt: input.alt ?? '',
    });
    const { url, fields } = await this.storage.presignUpload(
      key,
      input.contentType,
      rules.maxBytes,
    );
    return { mediaId: media.id, url, fields, path: mediaPath(key) };
  }

  /** Step 2: after the browser's upload, check S3 really has the file, then mark it READY. */
  async completeUpload(id: number): Promise<MediaItem> {
    const media = await this.media.findById(id);
    if (!media) throw new NotFoundException('Upload not found');
    if (media.status === 'READY') return toMediaItem(media);

    const object = await this.storage.head(media.key);
    const rules = MEDIA_RULES[media.kind];
    if (!object || object.contentType !== media.contentType || object.sizeBytes > rules.maxBytes) {
      throw new BadRequestException('The file was not uploaded, or does not match the request');
    }
    await this.media.update(id, { status: 'READY', sizeBytes: object.sizeBytes });
    return this.get(id);
  }

  async get(id: number): Promise<MediaItem> {
    const media = await this.media.findById(id);
    if (!media) throw new NotFoundException('File not found');
    return toMediaItem(media);
  }

  async list(query: ListMediaQuery): Promise<Paginated<MediaItem>> {
    const [items, total] = await this.media.findReadyPage(query.kind, toSkipTake(query));
    return paginate(items.map(toMediaItem), total, query);
  }

  async updateAlt(id: number, alt: string): Promise<MediaItem> {
    await this.media.update(id, { alt });
    return this.get(id);
  }

  /** Deletes the file and its record. Covers using it are cleared (onDelete: SetNull). */
  async remove(id: number): Promise<void> {
    const media = await this.media.findById(id);
    if (!media) throw new NotFoundException('File not found');
    await this.storage.delete(media.key);
    await this.media.delete(id);
  }

  /** A presigned download URL for a stable /media path, or null if unknown. */
  async downloadUrl(key: string): Promise<string | null> {
    if (!MEDIA_KEY_PATTERN.test(key)) return null;
    const media = await this.media.findReadyByKey(key);
    return media ? this.storage.presignDownload(media.key) : null;
  }

  async resumeUrl(): Promise<string | null> {
    const resume = await this.media.findLatestReady('RESUME');
    if (!resume) return null;
    return this.storage.presignDownload(resume.key, `inline; filename="${this.resumeFilename}"`);
  }

  async resumeInfo(): Promise<ResumeInfo> {
    const resume = await this.media.findLatestReady('RESUME');
    return { available: Boolean(resume), updatedAt: resume?.createdAt.toISOString() ?? null };
  }

  /** Used by projects and posts to validate a cover image. */
  async assertCover(id: number | null | undefined): Promise<void> {
    if (!id) return;
    if ((await this.media.countReadyImages([id])) !== 1) {
      throw new BadRequestException('The cover must be an uploaded image');
    }
  }

  /** Daily: remove uploads that were requested but never completed. */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupAbandonedUploads(now = new Date()): Promise<number> {
    if (!this.jobsEnabled) return 0;
    const stale = await this.media.findStalePending(new Date(now.getTime() - DAY_MS));
    for (const media of stale) {
      await this.storage.delete(media.key).catch(() => undefined);
      await this.media.delete(media.id);
    }
    if (stale.length) this.logger.log(`Removed ${stale.length} abandoned uploads`);
    return stale.length;
  }
}
