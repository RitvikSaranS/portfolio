import Link from 'next/link';
import type { ContentState } from '@portfolio/shared';
import { AdminPageHeader, ButtonLink, StateBadge, formatDateTime } from '@/components/admin/ui';
import { countByState, getAdminPosts, getAdminProjects } from '@/lib/admin/queries';

export const metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const [projects, posts, scheduledProjects, scheduledPosts] = await Promise.all([
    countByState(getAdminProjects),
    countByState(getAdminPosts),
    getAdminProjects({ state: 'scheduled' }, 10),
    getAdminPosts({ state: 'scheduled' }, 10),
  ]);
  const upcoming = [
    ...scheduledProjects.items.map((item) => ({
      ...item,
      href: `/admin/projects/${item.id}`,
      kind: 'Project',
    })),
    ...scheduledPosts.items.map((item) => ({
      ...item,
      href: `/admin/posts/${item.id}`,
      kind: 'Post',
    })),
  ].sort((a, b) => (a.publishedAt ?? '').localeCompare(b.publishedAt ?? ''));

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        actions={
          <>
            <ButtonLink href="/admin/posts/new" variant="primary">
              New post
            </ButtonLink>
            <ButtonLink href="/admin/projects/new">New project</ButtonLink>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Counts title="Posts" href="/admin/posts" counts={posts} />
        <Counts title="Projects" href="/admin/projects" counts={projects} />
      </div>
      <section className="mt-10">
        <h2 className="mb-3 font-semibold">Coming up</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted">Nothing scheduled.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border text-sm">
            {upcoming.map((item) => (
              <li
                key={item.href}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
              >
                <Link href={item.href} className="font-medium hover:text-accent">
                  <span className="mr-2 text-xs text-muted">{item.kind}</span>
                  {item.title}
                </Link>
                <span className="text-muted">{formatDateTime(item.publishedAt)} IST</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Counts({
  title,
  href,
  counts,
}: {
  title: string;
  href: string;
  counts: Record<ContentState, number>;
}) {
  return (
    <section className="rounded-lg border border-border p-5">
      <h2 className="font-semibold">
        <Link href={href} className="hover:text-accent">
          {title}
        </Link>
      </h2>
      <ul className="mt-3 flex gap-6">
        {(Object.keys(counts) as ContentState[]).map((state) => (
          <li key={state} className="flex flex-col items-start gap-1">
            <Link href={`${href}?state=${state}`} className="text-2xl font-bold hover:text-accent">
              {counts[state]}
            </Link>
            <StateBadge state={state} />
          </li>
        ))}
      </ul>
    </section>
  );
}
