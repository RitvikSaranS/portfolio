import { CategoryManager } from '@/components/admin/category-manager';
import { AdminPageHeader } from '@/components/admin/ui';
import { getAdminCategories } from '@/lib/admin/queries';

export const metadata = { title: 'Technologies' };

export default async function CategoriesPage() {
  const categories = await getAdminCategories();
  return (
    <>
      <AdminPageHeader
        title="Technologies"
        description="Shared by projects and posts. Each one gets a page at /tech/<slug>."
      />
      <CategoryManager categories={categories} />
    </>
  );
}
