import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import { CategoryList } from '@/components/category-list';
import { Container } from '@/components/container';
import { ExternalLink } from '@/components/external-link';
import { Markdown } from '@/components/markdown';
import { AiSummary } from '@/components/reading/ai-summary';
import { ReadingProgress } from '@/components/reading/reading-progress';
import { SeriesBox, SeriesNav } from '@/components/reading/series-box';
import { WithToc } from '@/components/reading/with-toc';
import { getPost, getPosts, getRedirect } from '@/lib/content';
import { formatDate } from '@/lib/format';
import { extractHeadings } from '@/lib/markdown/headings';

export async function generateStaticParams() {
  const { items } = await getPosts();
  return items.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata(props: PageProps<'/blog/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params;
  const post = await getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    // Cross-posted copies point search engines at the original.
    alternates: { canonical: post.canonicalUrl ?? `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt ?? undefined,
      tags: post.categories.map((category) => category.name),
    },
  };
}

async function PostDetails({ params }: Pick<PageProps<'/blog/[slug]'>, 'params'>) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) {
    const renamed = await getRedirect('post', slug);
    if (renamed) permanentRedirect(`/blog/${renamed}`);
    notFound();
  }

  const crossPosts = [
    { label: 'Medium', href: post.mediumUrl },
    { label: 'Hashnode', href: post.hashnodeUrl },
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));

  const header = (
    <header className="pt-10 pb-6">
      <p className="text-sm text-muted">
        {post.publishedAt && (
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        )}
        {' · '}
        {post.readingMinutes} min read
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {post.title}
      </h1>
      <div className="mt-5">
        <CategoryList categories={post.categories} />
      </div>
      <div className="mt-8">
        {post.series && <SeriesBox series={post.series} />}
        <aside className="rounded-xl border border-border bg-foreground/[0.03] p-5">
          <p className="text-xs font-semibold tracking-wider text-accent uppercase">TL;DR</p>
          <p className="mt-2">{post.excerpt}</p>
        </aside>
        {post.hasAiSummary && <AiSummary entity="posts" slug={post.slug} />}
      </div>
    </header>
  );

  return (
    <article>
      <ReadingProgress />
      <WithToc headings={extractHeadings(post.content)} header={header}>
        <Markdown content={post.content} />

        {crossPosts.length > 0 && (
          <footer className="mt-12 flex flex-wrap items-center gap-5 border-t border-border pt-6">
            <span className="text-sm text-muted">Also published on</span>
            {crossPosts.map((link) => (
              <ExternalLink key={link.label} href={link.href}>
                {link.label}
              </ExternalLink>
            ))}
          </footer>
        )}
        {post.series && <SeriesNav series={post.series} />}
      </WithToc>
    </article>
  );
}

export default function PostPage(props: PageProps<'/blog/[slug]'>) {
  return (
    <Container className="max-w-3xl xl:max-w-6xl">
      <Link href="/blog" className="mt-8 inline-block text-sm text-muted hover:text-accent">
        ← All posts
      </Link>
      <Suspense fallback={<p className="py-14 text-muted">Loading post…</p>}>
        <PostDetails params={props.params} />
      </Suspense>
    </Container>
  );
}
