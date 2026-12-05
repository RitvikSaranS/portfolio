import type { ProjectType } from '@portfolio/shared';

export function ProjectTypeBadge({ type }: { type: ProjectType }) {
  const professional = type === 'PROFESSIONAL';
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
        professional
          ? 'bg-accent/10 text-accent'
          : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
      }`}
    >
      {professional ? 'Professional' : 'Personal'}
    </span>
  );
}
