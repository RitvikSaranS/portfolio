import { site } from '@/content/site';
import { ogContentType, ogSize, renderOgImage } from '@/lib/og';

export const alt = `${site.name}: ${site.headline}`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderOgImage({
    eyebrow: 'Portfolio & blog',
    title: site.name,
    description: site.headline,
  });
}
