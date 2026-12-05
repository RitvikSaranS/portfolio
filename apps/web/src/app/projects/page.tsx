import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { ResultsBar } from '@/components/filters/results-bar';
import { SearchBox } from '@/components/filters/search-box';
import { SearchBoxFallback } from '@/components/filters/search-box-fallback';
import { TechFilter } from '@/components/filters/tech-filter';
import { TypeTabs } from '@/components/filters/type-tabs';
import { PageHeader } from '@/components/page-header';
import { ProjectCard } from '@/components/project-card';
import { getCategories, getProjectCounts, getProjects } from '@/lib/content';
import { parseFilters } from '@/lib/filters';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Professional and personal projects, with case studies. Filter by technology.',
};

const PATH = '/projects';

async function ProjectResults({ searchParams }: Pick<PageProps<'/projects'>, 'searchParams'>) {
  const state = parseFilters(await searchParams);
  const [page, counts, categories] = await Promise.all([
    getProjects({ type: state.type, tech: state.tech, q: state.q }),
    getProjectCounts(),
    getCategories(),
  ]);

  return (
    <div className="space-y-6">
      <TypeTabs pathname={PATH} state={state} counts={counts} />
      <TechFilter
        pathname={PATH}
        state={state}
        categories={categories.filter((category) => category.projectCount > 0)}
      />
      <ResultsBar pathname={PATH} state={state} total={page.total} noun={['project', 'projects']} />
      {page.items.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {page.items.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-10 text-center text-muted">
          No projects match these filters.
        </p>
      )}
    </div>
  );
}

export default function ProjectsPage(props: PageProps<'/projects'>) {
  const placeholder = 'Search projects by name…';
  return (
    <Container>
      <PageHeader title="Projects">
        Things I&apos;ve designed and built, at work and on my own. Open any project for the full
        case study.
      </PageHeader>
      <div className="mb-6">
        <Suspense fallback={<SearchBoxFallback placeholder={placeholder} />}>
          <SearchBox label="Search projects" placeholder={placeholder} />
        </Suspense>
      </div>
      <Suspense fallback={<p className="py-10 text-muted">Loading projects…</p>}>
        <ProjectResults searchParams={props.searchParams} />
      </Suspense>
    </Container>
  );
}
