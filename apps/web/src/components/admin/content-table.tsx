import Link from 'next/link';
import type { ContentState } from '@portfolio/shared';
import { StateBadge, formatDateTime } from './ui';

export interface ContentRow {
  id: number;
  title: string;
  state: ContentState;
  publishedAt: string | null;
  updatedAt: string;
  detail?: string | null;
}

const FILTERS: { label: string; state?: ContentState }[] = [
  { label: 'All' },
  { label: 'Drafts', state: 'draft' },
  { label: 'Scheduled', state: 'scheduled' },
  { label: 'Live', state: 'live' },
];

/** State filter tabs for an admin list. */
export function StateFilter({ basePath, current }: { basePath: string; current?: string }) {
  return (
    <nav aria-label="Filter by state" className="mb-4 flex gap-1 text-sm">
      {FILTERS.map((filter) => {
        const active = (filter.state ?? undefined) === (current || undefined);
        return (
          <Link
            key={filter.label}
            href={filter.state ? `${basePath}?state=${filter.state}` : basePath}
            aria-current={active ? 'page' : undefined}
            className={`rounded-md px-3 py-1 ${active ? 'bg-accent/10 font-medium text-accent' : 'text-muted hover:text-foreground'}`}
          >
            {filter.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ContentTable({ rows, basePath }: { rows: ContentRow[]; basePath: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted">Nothing here yet.</p>;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border text-xs text-muted">
          <tr>
            <th className="px-4 py-2 font-medium">Title</th>
            <th className="px-4 py-2 font-medium">State</th>
            <th className="px-4 py-2 font-medium">Goes live</th>
            <th className="px-4 py-2 font-medium">Updated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-accent/5">
              <td className="px-4 py-2.5">
                <Link href={`${basePath}/${row.id}`} className="font-medium hover:text-accent">
                  {row.title}
                </Link>
                {row.detail && <span className="block text-xs text-muted">{row.detail}</span>}
              </td>
              <td className="px-4 py-2.5">
                <StateBadge state={row.state} />
              </td>
              <td className="px-4 py-2.5 whitespace-nowrap text-muted">
                {formatDateTime(row.publishedAt)}
              </td>
              <td className="px-4 py-2.5 whitespace-nowrap text-muted">
                {formatDateTime(row.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Previous / next page links for an admin list. */
export function Pager({
  basePath,
  page,
  totalPages,
  params,
}: {
  basePath: string;
  page: number;
  totalPages: number;
  params: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  const href = (target: number) => {
    const query = new URLSearchParams(
      Object.entries({ ...params, page: String(target) }).filter(
        (entry): entry is [string, string] => Boolean(entry[1]),
      ),
    );
    return `${basePath}?${query}`;
  };
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center gap-4 text-sm">
      {page > 1 && <Link href={href(page - 1)}>← Previous</Link>}
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>
      {page < totalPages && <Link href={href(page + 1)}>Next →</Link>}
    </nav>
  );
}
