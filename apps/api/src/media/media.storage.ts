import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketCorsCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Env } from '../config/env.js';

const UPLOAD_EXPIRES_S = 5 * 60;
export const DOWNLOAD_EXPIRES_S = 60 * 60;

/**
 * The private S3 bucket. The API never handles file bytes: browsers upload with a
 * presigned POST and download through short-lived presigned GET URLs.
 */
@Injectable()
export class MediaStorage implements OnModuleInit {
  private readonly logger = new Logger(MediaStorage.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly local: boolean;
  private readonly siteOrigin: string;

  constructor(config: ConfigService<Env, true>) {
    const endpoint = config.get('S3_ENDPOINT', { infer: true });
    const accessKeyId = config.get('S3_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = config.get('S3_SECRET_ACCESS_KEY', { infer: true });
    this.bucket = config.get('S3_BUCKET', { infer: true });
    this.siteOrigin = config.get('SITE_ORIGIN', { infer: true });
    this.local = Boolean(endpoint);
    this.s3 = new S3Client({
      region: config.get('AWS_REGION', { infer: true }),
      ...(endpoint && { endpoint, forcePathStyle: true }),
      ...(accessKeyId && secretAccessKey && { credentials: { accessKeyId, secretAccessKey } }),
    });
  }

  /** In development, create the bucket and its CORS rule so no manual setup is needed. */
  async onModuleInit(): Promise<void> {
    if (!this.local) return;
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.logger.log(`Created local bucket "${this.bucket}"`);
        await this.s3.send(
          new PutBucketCorsCommand({
            Bucket: this.bucket,
            CORSConfiguration: {
              CORSRules: [
                {
                  AllowedMethods: ['POST'],
                  AllowedOrigins: [this.siteOrigin],
                  AllowedHeaders: ['*'],
                },
              ],
            },
          }),
        );
      } catch (error) {
        this.logger.warn(`Local S3 is not reachable: ${(error as Error).message}`);
      }
    }
  }

  /**
   * An upload form for exactly one key, content type and size range. S3 rejects
   * anything else, so the browser can't upload a different file or overwrite another key.
   */
  presignUpload(key: string, contentType: string, maxBytes: number) {
    return createPresignedPost(this.s3, {
      Bucket: this.bucket,
      Key: key,
      Conditions: [
        ['content-length-range', 1, maxBytes],
        ['eq', '$Content-Type', contentType],
      ],
      Fields: { 'Content-Type': contentType },
      Expires: UPLOAD_EXPIRES_S,
    });
  }

  /** Size and type of an uploaded object, or null if it isn't there. */
  async head(key: string): Promise<{ sizeBytes: number; contentType: string } | null> {
    try {
      const head = await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return { sizeBytes: head.ContentLength ?? 0, contentType: head.ContentType ?? '' };
    } catch {
      return null;
    }
  }

  presignDownload(key: string, disposition?: string): Promise<string> {
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: disposition,
      }),
      { expiresIn: DOWNLOAD_EXPIRES_S },
    );
  }

  async delete(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
