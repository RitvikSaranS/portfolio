import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { ResultsBar } from '@/components/filters/results-bar';
import { SearchBox } from '@/components/filters/search-box';
import { SearchBoxFallback } from '@/components/filters/search-box-fallback';
import { TechFilter } from '@/components/filters/tech-filter';
import { NewsletterCard } from '@/components/newsletter-form';
import { PageHeader } from '@/components/page-header';
import { PostList } from '@/components/post-card';
import { site } from '@/content/site';
import { getCategories, getPosts } from '@/lib/content';
import { parseFilters } from '@/lib/filters';

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Notes, lessons and opinions on building software.',
};

const PATH = '/blog';

async function PostResults({ searchParams }: Pick<PageProps<'/blog'>, 'searchParams'>) {
  const state = parseFilters(await searchParams);
  const [page, categories] = await Promise.all([
    getPosts({ tech: state.tech, q: state.q }),
    getCategories(),
  ]);
  const filters = { ...state, type: undefined };

  // "Start here" shows only on the unfiltered list, once there are enough posts to need it.
  const unfiltered = !state.q && state.tech.length === 0 && page.total > 3;
  const startHere = unfiltered
    ? site.startHere
        .map((slug) => page.items.find((post) => post.slug === slug))
        .filter((post) => post !== undefined)
    : [];

  return (
    <div className="space-y-6">
      {startHere.length > 0 && (
        <section
          aria-labelledby="start-here"
          className="rounded-xl border border-accent/30 bg-accent/5 px-5 pt-4 pb-1"
        >
          <h2 id="start-here" className="font-mono text-xs tracking-wider text-accent uppercase">
            Start here
          </h2>
          <PostList posts={startHere} />
        </section>
      )}
      <TechFilter
        pathname={PATH}
        state={filters}
        categories={categories.filter((category) => category.postCount > 0)}
      />
      <ResultsBar pathname={PATH} state={filters} total={page.total} noun={['post', 'posts']} />
      <PostList posts={page.items} empty="No posts match these filters." />
    </div>
  );
}

export default function BlogPage(props: PageProps<'/blog'>) {
  const placeholder = 'Search posts by title…';
  return (
    <Container>
      <PageHeader title="Blog">
        Notes, lessons and opinions. Each post starts with a TL;DR if you&apos;re short on time.
      </PageHeader>
      <div className="mb-6">
        <Suspense fallback={<SearchBoxFallback placeholder={placeholder} />}>
          <SearchBox label="Search posts" placeholder={placeholder} />
        </Suspense>
      </div>
      <Suspense fallback={<p className="py-10 text-muted">Loading posts…</p>}>
        <PostResults searchParams={props.searchParams} />
      </Suspense>
      <div className="mt-16">
        <NewsletterCard />
      </div>
    </Container>
  );
}
