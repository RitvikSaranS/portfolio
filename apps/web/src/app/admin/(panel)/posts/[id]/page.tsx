import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { AdminPost } from '@portfolio/shared';
import { ClientOnly } from '@/components/admin/client-only';
import { PostEditor } from '@/components/admin/post-editor';
import { AdminPageHeader } from '@/components/admin/ui';
import { AdminApiError, adminFetch } from '@/lib/admin/api';
import { getAdminCategories, getAdminProjects, getAllMedia } from '@/lib/admin/queries';

export const metadata = { title: 'Edit post' };

export default async function EditPostPage({ params }: PageProps<'/admin/posts/[id]'>) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [post, categories, projects, images] = await Promise.all([
    adminFetch<AdminPost>(`/admin/posts/${id}`).catch((error: unknown) => {
      if (error instanceof AdminApiError && error.status === 404) notFound();
      throw error;
    }),
    getAdminCategories(),
    getAdminProjects({}, 50),
    getAllMedia('IMAGE'),
  ]);
  return (
    <>
      <AdminPageHeader
        title={post.title}
        actions={
          post.state === 'live' ? (
            <Link href={`/blog/${post.slug}`} className="text-sm hover:text-accent">
              View on site →
            </Link>
          ) : undefined
        }
      />
      <ClientOnly>
        <PostEditor
          key={post.id}
          post={post}
          categories={categories}
          projects={projects.items}
          images={images}
        />
      </ClientOnly>
    </>
  );
}
