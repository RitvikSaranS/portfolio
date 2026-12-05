import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { NewsletterAction } from '@/components/newsletter-action';

export const metadata: Metadata = {
  title: 'Confirm your subscription',
  robots: { index: false, follow: false },
};

export default function Page({ searchParams }: PageProps<'/newsletter/confirm'>) {
  return (
    <Container className="max-w-2xl py-16">
      <h1 className="text-3xl font-bold tracking-tight">Confirm your subscription</h1>
      <p className="mt-3 mb-8 text-muted">
        One click and you&apos;ll get an email whenever I publish a new post or project.
      </p>
      <Suspense>
        <Action searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Action({ searchParams }: Pick<PageProps<'/newsletter/confirm'>, 'searchParams'>) {
  const { token } = await searchParams;
  if (typeof token !== 'string' || !token) {
    return (
      <p className="text-sm text-red-600 dark:text-red-400">
        This link is incomplete. Open it from the email again.
      </p>
    );
  }
  return <NewsletterAction action="confirm" token={token} />;
}
