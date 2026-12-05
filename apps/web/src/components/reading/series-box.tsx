import Link from 'next/link';
import type { PostSeries } from '@portfolio/shared';

/** "Part 2 of 4 · Project" with a link back to the project. */
export function SeriesBox({ series }: { series: PostSeries }) {
  return (
    <p className="mb-6 rounded-lg border border-border px-4 py-3 text-sm">
      <span className="font-medium">
        Part {series.part} of {series.total}
      </span>
      <span className="text-muted"> in </span>
      <Link
        href={`/projects/${series.project.slug}`}
        className="font-medium text-accent hover:underline"
      >
        {series.project.title}
      </Link>
    </p>
  );
}

/** Previous / next links at the end of a series post. */
export function SeriesNav({ series }: { series: PostSeries }) {
  if (!series.previous && !series.next) return null;
  return (
    <nav aria-label="Series" className="mt-12 grid gap-4 sm:grid-cols-2">
      {series.previous ? (
        <Link
          href={`/blog/${series.previous.slug}`}
          className="rounded-xl border border-border p-4 hover:border-accent"
        >
          <span className="text-xs text-muted">← Previous part</span>
          <span className="mt-1 block font-medium">{series.previous.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {series.next && (
        <Link
          href={`/blog/${series.next.slug}`}
          className="rounded-xl border border-border p-4 text-right hover:border-accent"
        >
          <span className="text-xs text-muted">Next part →</span>
          <span className="mt-1 block font-medium">{series.next.title}</span>
        </Link>
      )}
    </nav>
  );
}
