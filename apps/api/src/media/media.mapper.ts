import type { CoverImage, MediaItem } from '@portfolio/shared';
import type { Media } from '../generated/prisma/client.js';
import type { MediaWithUses } from './media.repository.js';

/** The stable public path: content stores this, never a presigned URL (which expires). */
export function mediaPath(key: string): string {
  return `/media/${key}`;
}

export function toMediaItem(media: MediaWithUses): MediaItem {
  return {
    id: media.id,
    kind: media.kind,
    path: mediaPath(media.key),
    contentType: media.contentType,
    sizeBytes: media.sizeBytes,
    width: media.width,
    height: media.height,
    alt: media.alt,
    coverUses: media._count.projectCovers + media._count.postCovers,
    createdAt: media.createdAt.toISOString(),
  };
}

export function toCoverImage(media: Media | null): CoverImage | null {
  if (!media || media.status !== 'READY') return null;
  return { path: mediaPath(media.key), alt: media.alt, width: media.width, height: media.height };
}
