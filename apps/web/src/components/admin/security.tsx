'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { PASSWORD_MIN_LENGTH, type SessionInfo } from '@portfolio/shared';
import { changePassword, revokeSession, signOut } from '@/lib/admin/actions';
import { Button, Field, Notice, formatDateTime, inputClass } from './ui';

/** "Chrome on Windows" from a user agent, good enough to recognise a device. */
function describeDevice(userAgent: string | null): string {
  if (!userAgent) return 'Unknown device';
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Chrome\//.test(userAgent)
      ? 'Chrome'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'Browser';
  const os = /Windows/.test(userAgent)
    ? 'Windows'
    : /Android/.test(userAgent)
      ? 'Android'
      : /iPhone|iPad/.test(userAgent)
        ? 'iOS'
        : /Mac OS/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : 'unknown OS';
  return `${browser} on ${os}`;
}

export function SessionList({ sessions }: { sessions: SessionInfo[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-border rounded-lg border border-border text-sm">
        {sessions.map((session) => (
          <li
            key={session.id}
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
          >
            <span>
              <span className="font-medium">{describeDevice(session.userAgent)}</span>
              <span className="text-muted">
                {' '}
                · {session.method === 'api' ? 'API token' : session.method} · {session.ip ?? 'unknown IP'} · active{' '}
                {formatDateTime(session.lastSeenAt)}
              </span>
              {session.current && <span className="ml-2 text-xs text-accent">This device</span>}
            </span>
            {!session.current && (
              <Button
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await revokeSession(session.id);
                    router.refresh();
                  })
                }
              >
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      <form action={signOut.bind(null, true)}>
        <Button type="submit" variant="danger">
          Sign out everywhere
        </Button>
      </form>
    </div>
  );
}

export function PasswordForm() {
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const newPassword = String(data.get('newPassword'));
        if (newPassword !== data.get('confirm')) {
          setMessage({ tone: 'error', text: 'The new passwords do not match.' });
          return;
        }
        startTransition(async () => {
          const result = await changePassword({
            currentPassword: String(data.get('currentPassword')),
            newPassword,
          });
          if (result.ok) form.reset();
          setMessage(
            result.ok
              ? { tone: 'success', text: 'Password changed. Other devices were signed out.' }
              : { tone: 'error', text: result.error },
          );
        });
      }}
    >
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Field label="Current password">
        <input
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      <Field
        label="New password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters. A passphrase works well.`}
      >
        <input
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
          className={inputClass}
        />
      </Field>
      <Field label="Repeat new password">
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          className={inputClass}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        Change password
      </Button>
    </form>
  );
}
