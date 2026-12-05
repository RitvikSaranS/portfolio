'use client';

import { useRef, useState } from 'react';
import type { CoverImage, MediaItem } from '@portfolio/shared';
import { uploadFile } from '@/lib/admin/upload';
import { Button } from './ui';

/** Pick a cover from uploaded images, upload a new one, or remove it. */
export function CoverPicker({
  images,
  value,
  current,
  onChange,
}: {
  images: MediaItem[];
  value: number | null;
  /** The saved cover, shown until the image list says otherwise. */
  current: CoverImage | null;
  onChange: (id: number | null) => void;
}) {
  const [library, setLibrary] = useState(images);
  const [browsing, setBrowsing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const selected = library.find((image) => image.id === value) ?? (value ? current : null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const alt = window.prompt('Describe the image (alt text):', '') ?? '';
      const media = await uploadFile(file, 'IMAGE', alt);
      setLibrary((items) => [media, ...items]);
      onChange(media.id);
    } catch (uploadError) {
      setError((uploadError as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      <span className="font-medium">Cover image</span>
      {selected ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of a redirecting /media URL
        <img
          src={selected.path}
          alt={selected.alt}
          className="aspect-[1200/630] w-full rounded-md border border-border object-cover"
        />
      ) : (
        <p className="text-xs text-muted">None. Link previews use a generated image.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setBrowsing((open) => !open)} disabled={busy}>
          {browsing ? 'Close' : 'Choose…'}
        </Button>
        <Button onClick={() => fileInput.current?.click()} disabled={busy}>
          {busy ? 'Uploading…' : 'Upload…'}
        </Button>
        {value && (
          <Button variant="danger" onClick={() => onChange(null)}>
            Remove
          </Button>
        )}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/webp,image/jpeg,image/png,image/gif"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = '';
        }}
      />
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
      {browsing && (
        <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto rounded-md border border-border p-2">
          {library.length === 0 && <p className="col-span-3 text-xs text-muted">No images yet.</p>}
          {library.map((image) => (
            <button
              key={image.id}
              type="button"
              onClick={() => {
                onChange(image.id);
                setBrowsing(false);
              }}
              className={`overflow-hidden rounded border-2 ${image.id === value ? 'border-accent' : 'border-transparent'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              <img
                src={image.path}
                alt={image.alt}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
