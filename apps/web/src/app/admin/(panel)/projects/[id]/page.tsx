import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { AdminProject } from '@portfolio/shared';
import { ClientOnly } from '@/components/admin/client-only';
import { ProjectEditor } from '@/components/admin/project-editor';
import { AdminPageHeader } from '@/components/admin/ui';
import { AdminApiError, adminFetch } from '@/lib/admin/api';
import { getAdminCategories, getAllMedia } from '@/lib/admin/queries';

export const metadata = { title: 'Edit project' };

export default async function EditProjectPage({ params }: PageProps<'/admin/projects/[id]'>) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [project, categories, images] = await Promise.all([
    adminFetch<AdminProject>(`/admin/projects/${id}`).catch((error: unknown) => {
      if (error instanceof AdminApiError && error.status === 404) notFound();
      throw error;
    }),
    getAdminCategories(),
    getAllMedia('IMAGE'),
  ]);
  return (
    <>
      <AdminPageHeader
        title={project.title}
        actions={
          project.state === 'live' ? (
            <Link href={`/projects/${project.slug}`} className="text-sm hover:text-accent">
              View on site →
            </Link>
          ) : undefined
        }
      />
      <ClientOnly>
        <ProjectEditor key={project.id} project={project} categories={categories} images={images} />
      </ClientOnly>
    </>
  );
}
