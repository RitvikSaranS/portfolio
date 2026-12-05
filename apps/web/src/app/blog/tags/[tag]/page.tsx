import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { PostList } from '@/components/post-card';
import { getPosts } from '@/lib/content';

export async function generateStaticParams() {
  const posts = await getPosts();
  const tags = new Set(posts.flatMap((post) => post.categories.map((c) => c.slug)));
  return [...tags].map((tag) => ({ tag }));
}

export async function generateMetadata(props: PageProps<'/blog/tags/[tag]'>): Promise<Metadata> {
  const { tag } = await props.params;
  return { title: `Posts tagged “${decodeURIComponent(tag)}”` };
}

async function TaggedPosts({ params }: Pick<PageProps<'/blog/tags/[tag]'>, 'params'>) {
  const tag = decodeURIComponent((await params).tag);
  const posts = await getPosts({ tech: tag });

  return (
    <>
      <PageHeader title={`#${tag}`}>
        {posts.length} {posts.length === 1 ? 'post' : 'posts'}
      </PageHeader>
      <PostList posts={posts} />
    </>
  );
}

export default function TagPage(props: PageProps<'/blog/tags/[tag]'>) {
  return (
    <Container>
      <Link href="/blog" className="mt-8 inline-block text-sm text-muted hover:text-accent">
        ← All posts
      </Link>
      <Suspense fallback={<p className="py-14 text-muted">Loading posts…</p>}>
        <TaggedPosts params={props.params} />
      </Suspense>
    </Container>
  );
}
