import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { PostArticle } from '@/components/reading/post-article';
import { RelatedPosts } from '@/components/related-posts';
import { getPost, getPosts, getRedirect } from '@/lib/content';
import { coverOgImages } from '@/lib/og';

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
      images: coverOgImages(post.coverImage),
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

  return (
    <>
      <PostArticle post={post} />
      <RelatedPosts post={post} />
    </>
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
