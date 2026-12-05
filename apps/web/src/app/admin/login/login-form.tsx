'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Field, Notice, buttonClass, inputClass } from '@/components/admin/ui';

export function LoginForm({
  googleEnabled,
  initialError,
}: {
  googleEnabled: boolean;
  initialError: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    // Through this site's origin, so the session cookie is first-party.
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: form.get('username'), password: form.get('password') }),
    }).catch(() => null);
    setPending(false);
    if (response?.ok) {
      router.replace('/admin');
      router.refresh();
      return;
    }
    setError(
      response?.status === 429
        ? 'Too many attempts. Wait a few minutes and try again.'
        : 'Wrong username or password, or the account is locked for a few minutes.',
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-6">
      {error && <Notice>{error}</Notice>}
      {googleEnabled && (
        <>
          {/* A full page navigation: Google sign-in is a redirect flow. */}
          <a href="/api/auth/google" className={buttonClass('primary', 'w-full py-2')}>
            Continue with Google
          </a>
          <p className="text-center text-xs text-muted">or use your password</p>
        </>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Username">
          <input name="username" autoComplete="username" required className={inputClass} />
        </Field>
        <Field label="Password">
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </Field>
        <Button type="submit" variant={googleEnabled ? 'secondary' : 'primary'} disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in with password'}
        </Button>
      </form>
    </div>
  );
}
