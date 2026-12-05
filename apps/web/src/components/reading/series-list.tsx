import Link from 'next/link';
import type { SeriesPostRef } from '@portfolio/shared';

/** The posts written about a project, in part order. */
export function SeriesList({ posts }: { posts: SeriesPostRef[] }) {
  return (
    <section className="mt-14 border-t border-border pt-10">
      <h2 className="text-xl font-semibold tracking-tight">Writing about this project</h2>
      <ol className="mt-6 space-y-3">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link
              href={`/blog/${post.slug}`}
              className="group flex gap-4 rounded-xl border border-border p-4 hover:border-accent"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-accent">
                {post.part}
              </span>
              <span>
                <span className="block font-medium group-hover:text-accent">{post.title}</span>
                <span className="mt-1 block text-sm text-muted">{post.excerpt}</span>
                <span className="mt-1 block text-xs text-muted">
                  {post.readingMinutes} min read
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
