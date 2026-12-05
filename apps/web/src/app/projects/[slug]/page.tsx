import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import { CategoryList } from '@/components/category-list';
import { Container } from '@/components/container';
import { ExternalLink } from '@/components/external-link';
import { KeyResults } from '@/components/key-results';
import { Markdown } from '@/components/markdown';
import { ProjectTypeBadge } from '@/components/project-type-badge';
import { AiSummary } from '@/components/reading/ai-summary';
import { SeriesList } from '@/components/reading/series-list';
import { WithToc } from '@/components/reading/with-toc';
import { getProject, getProjects, getRedirect } from '@/lib/content';
import { formatDateRange } from '@/lib/format';
import { extractHeadings } from '@/lib/markdown/headings';

export async function generateStaticParams() {
  const { items } = await getProjects();
  return items.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata(props: PageProps<'/projects/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params;
  const project = await getProject(slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { type: 'article', title: project.title, description: project.summary },
  };
}

async function ProjectDetails({ params }: Pick<PageProps<'/projects/[slug]'>, 'params'>) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) {
    const renamed = await getRedirect('project', slug);
    if (renamed) permanentRedirect(`/projects/${renamed}`);
    notFound();
  }

  const dates = formatDateRange(project.startedAt, project.endedAt);
  const facts = [
    { label: 'Company', value: project.company },
    { label: 'Role', value: project.role },
    { label: 'Timeline', value: dates },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value));

  const header = (
    <header className="pt-10 pb-8">
      <div className="flex flex-wrap items-center gap-3">
        <ProjectTypeBadge type={project.type} />
      </div>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {project.title}
      </h1>
      <p className="mt-4 text-lg text-muted">{project.summary}</p>
      {facts.length > 0 && (
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-muted">{fact.label}</dt>
              <dd className="font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-8">
        <KeyResults highlights={project.highlights} />
      </div>
      {project.hasAiSummary && <AiSummary entity="projects" slug={project.slug} />}
      <div className="mt-6">
        <CategoryList categories={project.categories} />
      </div>
      {(project.liveUrl || project.repoUrl) && (
        <div className="mt-6 flex gap-5">
          {project.liveUrl && <ExternalLink href={project.liveUrl}>Live site</ExternalLink>}
          {project.repoUrl && <ExternalLink href={project.repoUrl}>Source code</ExternalLink>}
        </div>
      )}
    </header>
  );

  return (
    <article>
      <WithToc headings={extractHeadings(project.content)} header={header}>
        {project.content && (
          <div className="border-t border-border pt-8">
            <Markdown content={project.content} />
          </div>
        )}
        {project.series.length > 0 && <SeriesList posts={project.series} />}
      </WithToc>
    </article>
  );
}

export default function ProjectPage(props: PageProps<'/projects/[slug]'>) {
  return (
    <Container className="xl:max-w-6xl">
      <Link href="/projects" className="mt-8 inline-block text-sm text-muted hover:text-accent">
        ← All projects
      </Link>
      <Suspense fallback={<p className="py-14 text-muted">Loading project…</p>}>
        <ProjectDetails params={props.params} />
      </Suspense>
    </Container>
  );
}
