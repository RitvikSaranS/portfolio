import { getProject } from '@/lib/content';
import { ogContentType, ogSize, renderOgImage } from '@/lib/og';

export const alt = 'Project preview';
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const project = await getProject((await params).slug);
  if (!project) return renderOgImage({ title: 'Project not found' });
  return renderOgImage({
    eyebrow:
      project.type === 'PROFESSIONAL'
        ? `Professional project${project.company ? ` · ${project.company}` : ''}`
        : 'Personal project',
    title: project.title,
    description: project.summary,
    chips: project.categories.map((category) => category.name),
  });
}
