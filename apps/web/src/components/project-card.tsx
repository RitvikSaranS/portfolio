import Link from 'next/link';
import type { ProjectSummary } from '@portfolio/shared';
import { formatDateRange } from '@/lib/format';
import { TagList } from './tag-list';

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const dates = formatDateRange(project.startedAt, project.endedAt);

  return (
    <article className="group relative flex flex-col gap-3 rounded-xl border border-border p-5 transition-colors hover:border-accent">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold">
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0">
            {project.title}
          </Link>
        </h3>
        {project.featured && (
          <span className="shrink-0 text-xs font-medium text-accent">Featured</span>
        )}
      </div>
      <p className="text-sm text-muted">{project.summary}</p>
      <div className="mt-auto flex flex-col gap-3">
        <TagList tags={project.categories.map((category) => category.name)} />
        {dates && <p className="text-xs text-muted">{dates}</p>}
      </div>
    </article>
  );
}
