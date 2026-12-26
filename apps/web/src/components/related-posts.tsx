import type { PostDetail, PostSummary } from '@portfolio/shared';
import { getPosts } from '@/lib/content';
import { PostList } from './post-card';

const COUNT = 3;

/** Other posts that share the most technologies with this one; the newest fill any gap. */
export function pickRelated(post: PostDetail, posts: PostSummary[]): PostSummary[] {
  const mine = new Set(post.categories.map((category) => category.slug));
  const seriesNeighbours = new Set(
    [post.series?.previous?.slug, post.series?.next?.slug].filter(Boolean),
  );
  return posts
    .filter((other) => other.slug !== post.slug && !seriesNeighbours.has(other.slug))
    .map((other, index) => ({
      other,
      index,
      shared: other.categories.filter((category) => mine.has(category.slug)).length,
    }))
    .sort((a, b) => b.shared - a.shared || a.index - b.index)
    .slice(0, COUNT)
    .map(({ other }) => other);
}

export async function RelatedPosts({ post }: { post: PostDetail }) {
  const { items } = await getPosts();
  const related = pickRelated(post, items);
  if (related.length === 0) return null;
  return (
    <aside
      aria-labelledby="related-heading"
      className="mx-auto mt-16 max-w-3xl border-t border-border pt-10"
    >
      <h2 id="related-heading" className="text-xl font-semibold tracking-tight">
        Keep reading
      </h2>
      <PostList posts={related} />
    </aside>
  );
}
