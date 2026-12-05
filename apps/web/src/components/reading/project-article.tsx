import type { ProjectDetail } from '@portfolio/shared';
import { CategoryList } from '@/components/category-list';
import { CoverImage } from '@/components/cover-image';
import { ExternalLink } from '@/components/external-link';
import { KeyResults } from '@/components/key-results';
import { Markdown } from '@/components/markdown';
import { ProjectTypeBadge } from '@/components/project-type-badge';
import { formatDateRange } from '@/lib/format';
import { extractHeadings } from '@/lib/markdown/headings';
import { AiSummary } from './ai-summary';
import { SeriesList } from './series-list';
import { WithToc } from './with-toc';

/** A project as readers see it. Used by the project page and by private previews. */
export function ProjectArticle({
  project,
  preview = false,
}: {
  project: ProjectDetail;
  preview?: boolean;
}) {
  const dates = formatDateRange(project.startedAt, project.endedAt);
  const facts = [
    { label: 'Company', value: project.company },
    { label: 'Role', value: project.role },
    { label: 'Timeline', value: dates },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value));

  const header = (
    <header className="pt-10 pb-8">
      {project.coverImage && <CoverImage cover={project.coverImage} priority className="mb-8" />}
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
      {project.hasAiSummary && !preview && <AiSummary entity="projects" slug={project.slug} />}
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
