import { getPost } from '@/lib/content';
import { ogContentType, ogSize, renderOgImage } from '@/lib/og';

export const alt = 'Blog post preview';
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPost((await params).slug);
  if (!post) return renderOgImage({ title: 'Post not found' });
  return renderOgImage({
    eyebrow: `Blog · ${post.readingMinutes} min read`,
    title: post.title,
    description: post.excerpt,
    chips: post.categories.map((category) => category.name),
  });
}
