import Link from 'next/link';
import type { PostSummary } from '@portfolio/shared';
import { formatDate } from '@/lib/format';
import { CategoryList } from './category-list';
import { CoverImage } from './cover-image';

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="group relative flex flex-col gap-4 py-5 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-xs text-muted">
          {post.publishedAt && (
            <>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              {' · '}
            </>
          )}
          {post.readingMinutes} min read
        </p>
        <h3 className="text-lg font-semibold group-hover:text-accent">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">{post.excerpt}</p>
        <CategoryList categories={post.categories} size="xs" />
      </div>
      {post.coverImage && (
        <CoverImage cover={post.coverImage} className="aspect-[1200/630] sm:w-44 sm:shrink-0" />
      )}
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
