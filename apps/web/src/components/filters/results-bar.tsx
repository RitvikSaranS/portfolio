import Link from 'next/link';
import { hasFilters, type FilterState } from '@/lib/filters';

export function ResultsBar({
  pathname,
  state,
  total,
  noun,
}: {
  pathname: string;
  state: FilterState;
  total: number;
  noun: [string, string];
}) {
  return (
    <div className="flex items-center justify-between text-sm text-muted" aria-live="polite">
      <p>
        {total} {total === 1 ? noun[0] : noun[1]}
      </p>
      {hasFilters(state) && (
        <Link href={pathname} scroll={false} className="hover:text-accent">
          Clear filters ×
        </Link>
      )}
    </div>
  );
}
