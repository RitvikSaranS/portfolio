import type { Metadata } from 'next';
import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { PostList } from '@/components/post-card';
import { getPosts } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Notes, lessons and opinions on building software.',
};

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <Container>
      <PageHeader title="Blog">
        Notes, lessons and opinions. Each post starts with a TL;DR if you&apos;re short on time.
      </PageHeader>
      <PostList posts={posts} />
    </Container>
  );
}
