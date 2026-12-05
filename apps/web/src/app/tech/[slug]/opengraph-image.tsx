import { CATEGORY_GROUP_LABELS } from '@portfolio/shared';
import { getCategories } from '@/lib/content';
import { ogContentType, ogSize, renderOgImage } from '@/lib/og';

export const alt = 'Technology preview';
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = (await getCategories()).find((item) => item.slug === slug);
  if (!category) return renderOgImage({ title: 'Technology not found' });
  return renderOgImage({
    eyebrow: CATEGORY_GROUP_LABELS[category.group],
    title: category.name,
    description: `${category.projectCount} projects and ${category.postCount} posts`,
  });
}
