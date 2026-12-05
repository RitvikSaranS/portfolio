import { ClientOnly } from '@/components/admin/client-only';
import { ProjectEditor } from '@/components/admin/project-editor';
import { AdminPageHeader } from '@/components/admin/ui';
import { getAdminCategories, getAllMedia } from '@/lib/admin/queries';

export const metadata = { title: 'New project' };

export default async function NewProjectPage() {
  const [categories, images] = await Promise.all([getAdminCategories(), getAllMedia('IMAGE')]);
  return (
    <>
      <AdminPageHeader title="New project" />
      <ClientOnly>
        <ProjectEditor project={null} categories={categories} images={images} />
      </ClientOnly>
    </>
  );
}
