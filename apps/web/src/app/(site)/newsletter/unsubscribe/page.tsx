import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { NewsletterAction } from '@/components/newsletter-action';

export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false, follow: false },
};

export default function Page({ searchParams }: PageProps<'/newsletter/unsubscribe'>) {
  return (
    <Container className="max-w-2xl py-16">
      <h1 className="text-3xl font-bold tracking-tight">Unsubscribe</h1>
      <p className="mt-3 mb-8 text-muted">
        You&apos;ll stop getting emails about new posts and projects.
      </p>
      <Suspense>
        <Action searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Action({
  searchParams,
}: Pick<PageProps<'/newsletter/unsubscribe'>, 'searchParams'>) {
  const { token } = await searchParams;
  if (typeof token !== 'string' || !token) {
    return (
      <p className="text-sm text-red-600 dark:text-red-400">
        This link is incomplete. Open it from the email again.
      </p>
    );
  }
  return <NewsletterAction action="unsubscribe" token={token} />;
}
