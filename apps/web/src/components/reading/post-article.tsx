import type { PostDetail } from '@portfolio/shared';
import { CategoryList } from '@/components/category-list';
import { CoverImage } from '@/components/cover-image';
import { ExternalLink } from '@/components/external-link';
import { Markdown } from '@/components/markdown';
import { NewsletterCard } from '@/components/newsletter-form';
import { formatDate } from '@/lib/format';
import { extractHeadings } from '@/lib/markdown/headings';
import { AiSummary } from './ai-summary';
import { ReadingProgress } from './reading-progress';
import { SeriesBox, SeriesNav } from './series-box';
import { WithToc } from './with-toc';

/** A post as readers see it. Used by the post page and by private previews. */
export function PostArticle({ post, preview = false }: { post: PostDetail; preview?: boolean }) {
  const crossPosts = [
    { label: 'Medium', href: post.mediumUrl },
    { label: 'Hashnode', href: post.hashnodeUrl },
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));

  const header = (
    <header className="pt-10 pb-6">
      {post.coverImage && <CoverImage cover={post.coverImage} priority className="mb-8" />}
      <p className="text-sm text-muted">
        {post.publishedAt && (
          <>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            {' · '}
          </>
        )}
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
        {post.hasAiSummary && !preview && <AiSummary entity="posts" slug={post.slug} />}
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
        {!preview && (
          <div className="mt-12">
            <NewsletterCard />
          </div>
        )}
      </WithToc>
    </article>
  );
}
