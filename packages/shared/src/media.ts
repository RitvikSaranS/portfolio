import { z } from 'zod';
import { paginationQuerySchema } from './common.js';

export const mediaKindSchema = z.enum(['IMAGE', 'RESUME']);
export type MediaKind = z.infer<typeof mediaKindSchema>;

const MB = 1024 * 1024;

/** What may be uploaded (spec 001, 8.1). SVG is never allowed: it can carry scripts. */
export const MEDIA_RULES: Record<MediaKind, { types: Record<string, string>; maxBytes: number }> = {
  IMAGE: {
    types: { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif' },
    maxBytes: 5 * MB,
  },
  RESUME: { types: { 'application/pdf': 'pdf' }, maxBytes: 2 * MB },
};

/** Images are resized in the browser to at most this width before upload. */
export const IMAGE_MAX_WIDTH = 2000;

export const uploadRequestSchema = z.object({
  kind: mediaKindSchema,
  contentType: z.string().trim().toLowerCase().max(100),
  sizeBytes: z.number().int().positive(),
  width: z.number().int().positive().max(20000).optional(),
  height: z.number().int().positive().max(20000).optional(),
  alt: z.string().trim().max(300).optional(),
});
export type UploadRequest = z.infer<typeof uploadRequestSchema>;

/** A presigned POST: the browser sends `fields` plus the file to `url`, straight to S3. */
export interface PresignedUpload {
  mediaId: number;
  url: string;
  fields: Record<string, string>;
  /** The stable path to use in content once the upload is complete. */
  path: string;
}

export const updateMediaSchema = z.object({ alt: z.string().trim().max(300) });
export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;

export const listMediaQuerySchema = paginationQuerySchema.extend({
  kind: mediaKindSchema.default('IMAGE'),
});
export type ListMediaQuery = z.infer<typeof listMediaQuerySchema>;

export interface MediaItem {
  id: number;
  kind: MediaKind;
  /** Stable path, e.g. /media/images/2026/12/<uuid>.webp. Never a presigned URL. */
  path: string;
  contentType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  /** How many projects and posts use it as their cover. */
  coverUses: number;
  createdAt: string;
}

/** A cover image as shown on cards, pages, link previews and emails. */
export interface CoverImage {
  path: string;
  alt: string;
  width: number | null;
  height: number | null;
}

export interface ResumeInfo {
  available: boolean;
  updatedAt: string | null;
}
