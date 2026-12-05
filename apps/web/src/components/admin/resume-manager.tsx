'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import type { MediaItem } from '@portfolio/shared';
import { deleteMedia } from '@/lib/admin/actions';
import { uploadFile } from '@/lib/admin/upload';
import { Button, Notice, formatBytes, formatDateTime } from './ui';

export function ResumeManager({ resumes }: { resumes: MediaItem[] }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    try {
      await uploadFile(file, 'RESUME');
      router.refresh();
    } catch (uploadError) {
      setError((uploadError as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? 'Uploading…' : 'Upload new resume (PDF, up to 2 MB)'}
        </Button>
        {resumes.length > 0 && (
          <a href="/resume" target="_blank" rel="noopener" className="text-sm hover:text-accent">
            Open current resume →
          </a>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = '';
          }}
        />
      </div>
      {resumes.length === 0 ? (
        <p className="text-sm text-muted">No resume uploaded yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border text-sm">
          {resumes.map((resume, index) => (
            <li
              key={resume.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
            >
              <span>
                {formatDateTime(resume.createdAt)} · {formatBytes(resume.sizeBytes)}
                {index === 0 && (
                  <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                    Current
                  </span>
                )}
              </span>
              <Button
                variant="danger"
                disabled={pending}
                onClick={() =>
                  window.confirm(
                    index === 0
                      ? 'Delete the current resume? The previous one becomes current.'
                      : 'Delete this old resume?',
                  ) &&
                  startTransition(async () => {
                    const result = await deleteMedia(resume.id);
                    if (!result.ok) setError(result.error);
                    router.refresh();
                  })
                }
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
