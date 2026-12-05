import Link from 'next/link';
import type { PostSummary } from '@portfolio/shared';
import { formatDate } from '@/lib/format';
import { CategoryList } from './category-list';

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="group relative flex flex-col gap-2 py-5">
      <p className="text-xs text-muted">
        {post.publishedAt && (
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        )}
        {' · '}
        {post.readingMinutes} min read
      </p>
      <h3 className="text-lg font-semibold group-hover:text-accent">
        <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
          {post.title}
        </Link>
      </h3>
      <p className="text-sm text-muted">{post.excerpt}</p>
      <CategoryList categories={post.categories} size="xs" />
    </article>
  );
}

export function PostList({
  posts,
  empty = 'Nothing published yet. Check back soon.',
}: {
  posts: PostSummary[];
  empty?: string;
}) {
  if (posts.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <div className="divide-y divide-border">
      {posts.map((post) => (
        <PostCard key={post.slug} post={post} />
      ))}
    </div>
  );
}
