import { Suspense } from 'react';
import { cacheLife } from 'next/cache';
import type { AuthProviders } from '@portfolio/shared';
import { apiGet } from '@/lib/api-client';
import { LoginForm } from './login-form';

export const metadata = { title: 'Sign in' };

const ERRORS: Record<string, string> = {
  google: 'Google sign-in failed, or that Google account is not allowed.',
  'google-unavailable': 'Google sign-in is not set up yet. Use your password.',
};

async function getProviders(): Promise<AuthProviders> {
  'use cache';
  cacheLife('hours');
  return (await apiGet<AuthProviders>('/auth/providers')) ?? { google: false, password: true };
}

export default function LoginPage({ searchParams }: PageProps<'/admin/login'>) {
  return (
    <main id="main" className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Admin access only.</p>
        <Suspense>
          <LoginOptions searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginOptions({ searchParams }: Pick<PageProps<'/admin/login'>, 'searchParams'>) {
  const [providers, query] = await Promise.all([getProviders(), searchParams]);
  const error = typeof query.error === 'string' ? (ERRORS[query.error] ?? null) : null;
  return <LoginForm googleEnabled={providers.google} initialError={error} />;
}
