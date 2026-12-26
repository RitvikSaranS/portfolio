import Link from 'next/link';
import type { ProjectSummary } from '@portfolio/shared';
import { formatDateRange } from '@/lib/format';
import { CategoryList } from './category-list';
import { CoverImage } from './cover-image';
import { ProjectArt } from './project-art';
import { ProjectTypeBadge } from './project-type-badge';

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const dates = formatDateRange(project.startedAt, project.endedAt);

  return (
    <article className="group relative flex flex-col gap-3 rounded-xl border border-border p-5 transition-colors hover:border-accent">
      {project.coverImage ? (
        <CoverImage cover={project.coverImage} className="aspect-[1200/630]" />
      ) : (
        <ProjectArt slug={project.slug} />
      )}
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold group-hover:text-accent">
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0">
            {project.title}
          </Link>
        </h3>
        <ProjectTypeBadge type={project.type} />
      </div>
      {project.company && <p className="-mt-2 text-xs text-muted">{project.company}</p>}
      <p className="text-sm text-muted">{project.summary}</p>
      <div className="mt-auto flex flex-col gap-3">
        <CategoryList categories={project.categories} size="xs" />
        {dates && <p className="text-xs text-muted">{dates}</p>}
      </div>
    </article>
  );
}
