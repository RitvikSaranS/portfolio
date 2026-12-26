import Link from 'next/link';
import { ViewsChart } from '@/components/admin/views-chart';
import { AdminPageHeader } from '@/components/admin/ui';
import { getAdminViews } from '@/lib/admin/queries';

export const metadata = { title: 'Views' };

const RANGES = [7, 30, 90];

function TopList({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: { label: string; href?: string; views: number }[];
  empty: string;
}) {
  return (
    <section className="rounded-lg border border-border">
      <h2 className="border-b border-border px-4 py-2 text-sm font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted">{empty}</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="sr-only">
            <tr>
              <th>{title}</th>
              <th>Views</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="max-w-0 truncate px-4 py-2">
                  {row.href ? (
                    <a href={row.href} target="_blank" rel="noopener" className="hover:text-accent">
                      {row.label}
                    </a>
                  ) : (
                    row.label
                  )}
                </td>
                <td className="w-20 px-4 py-2 text-right tabular-nums">
                  {row.views.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default async function ViewsPage(props: PageProps<'/admin/views'>) {
  const raw = Number((await props.searchParams).days);
  const days = RANGES.includes(raw) ? raw : 30;
  const stats = await getAdminViews(days);

  return (
    <>
      <AdminPageHeader
        title="Views"
        description="Page views per day. No cookies, IP addresses or visitor data are kept, and bots are skipped."
      />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <p>
          <span className="block text-4xl font-semibold tabular-nums">
            {stats.total.toLocaleString()}
          </span>
          <span className="text-sm text-muted">views in the last {days} days</span>
        </p>
        <nav aria-label="Range" className="flex gap-1">
          {RANGES.map((range) => (
            <Link
              key={range}
              href={`/admin/views?days=${range}`}
              aria-current={range === days ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${
                range === days
                  ? 'bg-accent/10 font-medium text-accent'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              {range} days
            </Link>
          ))}
        </nav>
      </div>
      <ViewsChart daily={stats.daily} />
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <TopList
          title="Top pages"
          empty="No views yet."
          rows={stats.pages.map((page) => ({
            label: page.path,
            href: page.path,
            views: page.views,
          }))}
        />
        <TopList
          title="Where visitors came from"
          empty="No visits from other sites yet."
          rows={stats.referrers.map((referrer) => ({
            label: referrer.host,
            views: referrer.views,
          }))}
        />
      </div>
    </>
  );
}
