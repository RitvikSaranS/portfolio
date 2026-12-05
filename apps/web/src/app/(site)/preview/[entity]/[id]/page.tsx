import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { PreviewContent } from '@portfolio/shared';
import { Container } from '@/components/container';
import { PostArticle } from '@/components/reading/post-article';
import { ProjectArticle } from '@/components/reading/project-article';
import { apiGet } from '@/lib/api-client';

export const metadata: Metadata = {
  title: 'Preview',
  robots: { index: false, follow: false },
};

/** A private preview of a draft or scheduled item (spec 001, 6.5). Never cached. */
export default function PreviewPage(props: PageProps<'/preview/[entity]/[id]'>) {
  return (
    <Container className="max-w-3xl xl:max-w-6xl">
      <p
        role="status"
        className="mt-8 rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm"
      >
        Preview: not published yet. Please don&apos;t share this link.
      </p>
      <Suspense fallback={<p className="py-14 text-muted">Loading preview…</p>}>
        <Preview {...props} />
      </Suspense>
    </Container>
  );
}

async function Preview({ params, searchParams }: PageProps<'/preview/[entity]/[id]'>) {
  const [{ entity, id }, query] = await Promise.all([params, searchParams]);
  const token = typeof query.token === 'string' ? query.token : '';
  if (!['post', 'project'].includes(entity) || !/^\d+$/.test(id) || !token) notFound();

  const content = await apiGet<PreviewContent>(
    `/preview/${entity}/${id}?token=${encodeURIComponent(token)}`,
  );
  if (!content) notFound();
  return content.entity === 'post' ? (
    <PostArticle post={content.post} preview />
  ) : (
    <ProjectArticle project={content.project} preview />
  );
}
