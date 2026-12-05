import { ContentTable, Pager, StateFilter } from '@/components/admin/content-table';
import { AdminPageHeader, ButtonLink, inputClass } from '@/components/admin/ui';
import { getAdminPosts, firstParam } from '@/lib/admin/queries';

export const metadata = { title: 'Posts' };

export default async function AdminPostsPage({ searchParams }: PageProps<'/admin/posts'>) {
  const query = await searchParams;
  const params = {
    state: firstParam(query.state),
    q: firstParam(query.q),
    page: firstParam(query.page),
  };
  const result = await getAdminPosts(params);

  return (
    <>
      <AdminPageHeader
        title="Posts"
        actions={
          <ButtonLink href="/admin/posts/new" variant="primary">
            New post
          </ButtonLink>
        }
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <StateFilter basePath="/admin/posts" current={params.state} />
        <form className="mb-4">
          {params.state && <input type="hidden" name="state" value={params.state} />}
          <input
            type="search"
            name="q"
            defaultValue={params.q}
            placeholder="Search titles"
            aria-label="Search titles"
            className={`${inputClass} w-56`}
          />
        </form>
      </div>
      <ContentTable
        basePath="/admin/posts"
        rows={result.items.map((row) => ({
          ...row,
          detail: row.project
            ? `${row.project.title}${row.seriesOrder ? `, part ${row.seriesOrder}` : ''}`
            : null,
        }))}
      />
      <Pager
        basePath="/admin/posts"
        page={result.page}
        totalPages={result.totalPages}
        params={{ state: params.state, q: params.q }}
      />
    </>
  );
}
