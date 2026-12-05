import { IMAGE_MAX_WIDTH, MEDIA_RULES, type MediaItem, type MediaKind } from '@portfolio/shared';
import { completeUpload, requestUpload } from './actions';

/**
 * The browser's side of an upload (spec 001, 8.2): resize images, ask the API for
 * a presigned POST, send the file straight to S3, then confirm it.
 */
export async function uploadFile(file: File, kind: MediaKind, alt = ''): Promise<MediaItem> {
  const prepared = kind === 'IMAGE' ? await prepareImage(file) : { blob: file as Blob };
  const contentType = prepared.blob.type;
  const rules = MEDIA_RULES[kind];
  if (!rules.types[contentType]) {
    throw new Error(`Allowed types: ${Object.keys(rules.types).join(', ')}`);
  }
  if (prepared.blob.size > rules.maxBytes) {
    throw new Error(`The file is over the ${rules.maxBytes / 1024 / 1024} MB limit`);
  }

  const presigned = await requestUpload({
    kind,
    contentType,
    sizeBytes: prepared.blob.size,
    width: prepared.width,
    height: prepared.height,
    alt,
  });
  if (!presigned.ok) throw new Error(presigned.error);

  const form = new FormData();
  for (const [name, value] of Object.entries(presigned.data.fields)) form.append(name, value);
  form.append('file', prepared.blob);
  const s3 = await fetch(presigned.data.url, { method: 'POST', body: form });
  if (!s3.ok) throw new Error('The upload was rejected by storage');

  const completed = await completeUpload(presigned.data.mediaId);
  if (!completed.ok) throw new Error(completed.error);
  return completed.data;
}

/**
 * Scales an image down to IMAGE_MAX_WIDTH and re-encodes it as WebP. GIFs are kept
 * as they are (re-encoding would drop the animation).
 */
async function prepareImage(file: File): Promise<{ blob: Blob; width?: number; height?: number }> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return { blob: file };
  const { width, height } = bitmap;
  if (file.type === 'image/gif') {
    bitmap.close();
    return { blob: file, width, height };
  }
  const scale = Math.min(1, IMAGE_MAX_WIDTH / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.85),
  );
  // Some browsers can't encode WebP (they return PNG); keep the original if it's smaller.
  if (webp?.type === 'image/webp' && webp.size < file.size) {
    return { blob: webp, width: canvas.width, height: canvas.height };
  }
  return { blob: file, width, height };
}
