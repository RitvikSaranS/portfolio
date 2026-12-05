'use client';

import { useState } from 'react';
import { MIN_SCHEDULE_LEAD_MS, type ContentState, type PublishAction } from '@portfolio/shared';
import { CopyButton } from '@/components/copy-button';
import { createPreviewLink, revokePreviewLinks, sendTestEmail } from '@/lib/admin/actions';
import { Button, StateBadge, formatDateTime, inputClass } from './ui';

const IST = 'Asia/Kolkata';

/** The admin's time zone: the browser's, or IST if it can't be read. */
function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || IST;
  } catch {
    return IST;
  }
}

/** "2026-12-24T09:30" for a datetime-local input, in local time. */
function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Draft / scheduled / live controls (spec 001, 6). Times are picked in the
 * browser's time zone and sent as UTC.
 */
export function PublishPanel({
  entity,
  id,
  state,
  publishedAt,
  launchedAt,
  busy,
  onAction,
  onDelete,
}: {
  entity: 'projects' | 'posts';
  id: number | null;
  state: ContentState | null;
  publishedAt: string | null;
  launchedAt: string | null;
  busy: boolean;
  onAction: (action: PublishAction) => void;
  onDelete: () => void;
}) {
  const timeZone = browserTimeZone();
  const [when, setWhen] = useState(() =>
    toLocalInput(
      state === 'scheduled' && publishedAt
        ? new Date(publishedAt)
        : new Date(Date.now() + 24 * 60 * 60 * 1000),
    ),
  );
  const [preview, setPreview] = useState<{ url: string; expiresAt: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [scheduleError, setScheduleError] = useState<string | null>(null);

  /** The API enforces the same rule; checking here gives a clearer message. */
  function schedule() {
    const date = new Date(when);
    if (Number.isNaN(date.getTime()) || date.getTime() < Date.now() + MIN_SCHEDULE_LEAD_MS) {
      setScheduleError('Pick a time at least 2 minutes from now');
      return;
    }
    setScheduleError(null);
    onAction({ action: 'schedule', publishAt: date });
  }

  async function sharePreview() {
    if (!id) return;
    const result = await createPreviewLink(entity, id);
    if (result.ok) setPreview(result.data);
    else setMessage(result.error);
  }

  async function testEmail() {
    if (!id) return;
    const result = await sendTestEmail(entity, id);
    setMessage(result.ok ? `Test email sent to ${result.data.to}.` : result.error);
  }

  async function revokePreviews() {
    if (!id || !window.confirm('Every preview link shared so far will stop working. Continue?'))
      return;
    const result = await revokePreviewLinks(entity, id);
    setPreview(null);
    setMessage(result.ok ? 'Preview links revoked.' : result.error);
  }

  return (
    <section
      aria-label="Publishing"
      className="flex flex-col gap-4 rounded-lg border border-border p-4 text-sm"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Publishing</h2>
        {state && <StateBadge state={state} />}
      </div>
      {state === 'scheduled' && (
        <p className="text-muted">
          Goes live {formatDateTime(publishedAt, timeZone)} ({timeZone})
        </p>
      )}
      {state === 'live' && (
        <p className="text-muted">Live since {formatDateTime(publishedAt, timeZone)}</p>
      )}
      {!id && <p className="text-muted">Save the draft first, then publish or schedule it.</p>}
      {id && (
        <>
          <div className="flex flex-wrap gap-2">
            {state !== 'live' && (
              <Button
                variant="primary"
                disabled={busy}
                onClick={() => onAction({ action: 'publish' })}
              >
                Publish now
              </Button>
            )}
            {state !== 'draft' && (
              <Button disabled={busy} onClick={() => onAction({ action: 'draft' })}>
                {state === 'live' ? 'Unpublish' : 'Cancel schedule'}
              </Button>
            )}
          </div>
          {state !== 'live' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="schedule" className="font-medium">
                Schedule
              </label>
              <div className="flex gap-2">
                <input
                  id="schedule"
                  type="datetime-local"
                  value={when}
                  onChange={(event) => setWhen(event.target.value)}
                  className={`${inputClass} min-w-0 flex-1`}
                />
                <Button disabled={busy} onClick={schedule}>
                  Schedule
                </Button>
              </div>
              <span className="text-xs text-muted">
                {scheduleError ?? `Your time zone: ${timeZone}`}
              </span>
            </div>
          )}
          {launchedAt && (
            <p className="text-xs text-muted">
              Announced {formatDateTime(launchedAt, timeZone)}. Republishing won&apos;t email
              subscribers again.
            </p>
          )}
          {state !== 'live' && (
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <h3 className="font-medium">Private preview</h3>
              {preview ? (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={preview.url}
                      aria-label="Preview link"
                      className={`${inputClass} text-xs`}
                    />
                    <CopyButton value={preview.url} />
                  </div>
                  <span className="text-xs text-muted">
                    Works until {formatDateTime(preview.expiresAt, timeZone)}. Shows the last saved
                    version.
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button onClick={sharePreview}>Share preview link</Button>
                  <Button onClick={revokePreviews}>Revoke links</Button>
                </div>
              )}
            </div>
          )}
          <div className="flex flex-col gap-1.5 border-t border-border pt-4">
            <h3 className="font-medium">Announcement email</h3>
            <div>
              <Button onClick={testEmail}>Send test to me</Button>
            </div>
            <span className="text-xs text-muted">
              Subscribers get it once, when this first goes live (if &quot;Email subscribers&quot;
              is on).
            </span>
          </div>
          {message && (
            <p role="status" className="text-xs text-muted">
              {message}
            </p>
          )}
          <div className="border-t border-border pt-4">
            <Button variant="danger" disabled={busy} onClick={onDelete}>
              Delete…
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
