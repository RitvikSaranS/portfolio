'use client';

import { useState, type FormEvent } from 'react';

type State = 'idle' | 'sending' | 'done' | 'error';

/**
 * Newsletter signup (double opt-in, spec 001, 7.1). The hidden `website` field is a
 * honeypot: people never see it, bots fill it in. The reply is the same for every address.
 */
export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<State>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('sending');
    const form = new FormData(event.currentTarget);
    const response = await fetch('/api/newsletter/subscribe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: form.get('email'), website: form.get('website') || undefined }),
    }).catch(() => null);
    setState(response?.ok ? 'done' : 'error');
  }

  if (state === 'done') {
    return (
      <p role="status" className="text-sm">
        <span className="font-medium">Check your inbox</span> and click the link to confirm. Nothing
        arrives until you do.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className={`flex gap-2 ${compact ? '' : 'flex-col sm:flex-row'}`}>
        <label
          htmlFor={compact ? 'newsletter-email-footer' : 'newsletter-email'}
          className="sr-only"
        >
          Email address
        </label>
        <input
          id={compact ? 'newsletter-email-footer' : 'newsletter-email'}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
        />
        {/* Honeypot: hidden from people and screen readers. */}
        <input
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {state === 'sending' ? 'Subscribing…' : 'Subscribe'}
        </button>
      </div>
      {state === 'error' ? (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          That didn&apos;t work. Check the address, or try again in a few minutes.
        </p>
      ) : (
        <p className="text-xs text-muted">
          Only new posts and projects. Your email is used for nothing else; unsubscribe any time.
        </p>
      )}
    </form>
  );
}

/** The signup as a card, for the home page and the end of posts. */
export function NewsletterCard() {
  return (
    <section aria-labelledby="newsletter-title" className="rounded-xl border border-border p-6">
      <h2 id="newsletter-title" className="text-lg font-semibold">
        Get new posts by email
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted">
        A short email when I publish something: the title, a TL;DR and a link.
      </p>
      <NewsletterForm />
    </section>
  );
}
