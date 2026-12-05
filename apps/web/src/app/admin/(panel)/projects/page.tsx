import { ContentTable, Pager, StateFilter } from '@/components/admin/content-table';
import { AdminPageHeader, ButtonLink, inputClass } from '@/components/admin/ui';
import { getAdminProjects, firstParam } from '@/lib/admin/queries';

export const metadata = { title: 'Projects' };

export default async function AdminProjectsPage({ searchParams }: PageProps<'/admin/projects'>) {
  const query = await searchParams;
  const params = {
    state: firstParam(query.state),
    q: firstParam(query.q),
    page: firstParam(query.page),
  };
  const result = await getAdminProjects(params);

  return (
    <>
      <AdminPageHeader
        title="Projects"
        actions={
          <ButtonLink href="/admin/projects/new" variant="primary">
            New project
          </ButtonLink>
        }
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <StateFilter basePath="/admin/projects" current={params.state} />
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
        basePath="/admin/projects"
        rows={result.items.map((row) => ({
          ...row,
          detail: row.type === 'PROFESSIONAL' ? 'Professional' : 'Personal',
        }))}
      />
      <Pager
        basePath="/admin/projects"
        page={result.page}
        totalPages={result.totalPages}
        params={{ state: params.state, q: params.q }}
      />
    </>
  );
}
