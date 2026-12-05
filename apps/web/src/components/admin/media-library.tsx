'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import type { MediaItem } from '@portfolio/shared';
import { CopyButton } from '@/components/copy-button';
import { deleteMedia, updateMediaAlt } from '@/lib/admin/actions';
import { uploadFile } from '@/lib/admin/upload';
import { siteConfig } from '@/lib/site';
import { Button, Notice, formatBytes, formatDateTime } from './ui';

export function MediaLibrary({ images }: { images: MediaItem[] }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  async function upload(files: File[]) {
    setUploading(true);
    setError(null);
    try {
      for (const file of files) await uploadFile(file, 'IMAGE');
      router.refresh();
    } catch (uploadError) {
      setError((uploadError as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function remove(image: MediaItem) {
    const warning =
      image.coverUses > 0
        ? `This image is the cover of ${image.coverUses} item(s); they will have no cover.\n\n`
        : '';
    if (
      !window.confirm(
        `${warning}Images used inside articles aren't tracked: any article using it will show a broken image. Delete it?`,
      )
    )
      return;
    startTransition(async () => {
      const result = await deleteMedia(image.id);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <Notice>{error}</Notice>}
      <div>
        <Button variant="primary" disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? 'Uploading…' : 'Upload images'}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="image/webp,image/jpeg,image/png,image/gif"
          multiple
          hidden
          onChange={(event) => {
            void upload(Array.from(event.target.files ?? []));
            event.target.value = '';
          }}
        />
      </div>
      {images.length === 0 ? (
        <p className="text-sm text-muted">
          No images yet. You can also paste images straight into an article.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((image) => (
            <li
              key={image.id}
              className="flex flex-col overflow-hidden rounded-lg border border-border"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of a redirecting /media URL */}
              <img
                src={image.path}
                alt={image.alt}
                loading="lazy"
                className="aspect-video w-full bg-foreground/5 object-contain"
              />
              <div className="flex flex-col gap-2 p-3 text-sm">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-muted">Alt text</span>
                  <input
                    defaultValue={image.alt}
                    placeholder="Describe the image"
                    onBlur={(event) => {
                      const alt = event.target.value.trim();
                      if (alt !== image.alt)
                        startTransition(async () => void (await updateMediaAlt(image.id, alt)));
                    }}
                    className="rounded border border-border bg-background px-2 py-1"
                  />
                </label>
                <p className="text-xs text-muted">
                  {image.width && image.height ? `${image.width}×${image.height} · ` : ''}
                  {formatBytes(image.sizeBytes)} · {formatDateTime(image.createdAt)}
                  {image.coverUses > 0 && ` · cover of ${image.coverUses}`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <CopyButton label="Copy Markdown" value={`![${image.alt}](${image.path})`} />
                  <CopyButton label="Copy link" value={`${siteConfig.url}${image.path}`} />
                  <Button
                    variant="danger"
                    className="ml-auto !py-1 text-xs"
                    disabled={pending}
                    onClick={() => remove(image)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
