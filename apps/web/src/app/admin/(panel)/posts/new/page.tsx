import { ClientOnly } from '@/components/admin/client-only';
import { PostEditor } from '@/components/admin/post-editor';
import { AdminPageHeader } from '@/components/admin/ui';
import { getAdminCategories, getAdminProjects, getAllMedia } from '@/lib/admin/queries';

export const metadata = { title: 'New post' };

export default async function NewPostPage() {
  const [categories, projects, images] = await Promise.all([
    getAdminCategories(),
    getAdminProjects({}, 50),
    getAllMedia('IMAGE'),
  ]);
  return (
    <>
      <AdminPageHeader title="New post" />
      <ClientOnly>
        <PostEditor post={null} categories={categories} projects={projects.items} images={images} />
      </ClientOnly>
    </>
  );
}
