'use client';

import { useState } from 'react';
import { NewsletterForm } from './newsletter-form';

type State = 'idle' | 'sending' | 'done' | 'error';

/**
 * The button on the confirm and unsubscribe pages. A click is required (not just
 * opening the link) because email scanners open links automatically.
 */
export function NewsletterAction({
  action,
  token,
}: {
  action: 'confirm' | 'unsubscribe';
  token: string;
}) {
  const [state, setState] = useState<State>('idle');
  const [message, setMessage] = useState<string | null>(null);

  async function submit() {
    setState('sending');
    const response = await fetch(`/api/newsletter/${action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token }),
    }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as { message?: string } | null;
    setMessage(body?.message ?? null);
    setState(response?.ok ? 'done' : 'error');
  }

  if (state === 'done') {
    return action === 'confirm' ? (
      <p role="status" className="text-lg">
        You&apos;re subscribed. A welcome email is on its way.
      </p>
    ) : (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-lg">
          You&apos;re unsubscribed and won&apos;t get any more emails.
        </p>
        <div className="max-w-md">
          <p className="mb-2 text-sm text-muted">Changed your mind? Subscribe again:</p>
          <NewsletterForm compact />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={submit}
        disabled={state === 'sending'}
        className="self-start rounded-md bg-accent px-5 py-2.5 font-medium text-white hover:opacity-90 disabled:opacity-50"
      >
        {action === 'confirm' ? 'Confirm subscription' : 'Unsubscribe'}
      </button>
      {state === 'error' && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {message ?? 'Something went wrong. Try again in a moment.'}
          {action === 'confirm' && ' You can sign up again from any page on this site.'}
        </p>
      )}
    </div>
  );
}
