import type { CoverImage } from '@portfolio/shared';
import { ImageResponse } from 'next/og';
import { site } from '@/content/site';

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = 'image/png';

const ACCENT = '#4f46e5';

function trim(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** The branded 1200×630 link-preview image used by every page (spec 001, S2). */
export function renderOgImage({
  eyebrow,
  title,
  description,
  chips = [],
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  chips?: string[];
}) {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: 'linear-gradient(135deg, #ffffff 0%, #eef2ff 100%)',
        color: '#18181b',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {eyebrow && (
          <div style={{ fontSize: 26, fontWeight: 600, color: ACCENT, display: 'flex' }}>
            {eyebrow}
          </div>
        )}
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, display: 'flex' }}>
          {trim(title, 90)}
        </div>
        {description && (
          <div style={{ fontSize: 28, lineHeight: 1.4, color: '#52525b', display: 'flex' }}>
            {trim(description, 160)}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 12 }}>
          {chips.slice(0, 4).map((chip) => (
            <div
              key={chip}
              style={{
                display: 'flex',
                fontSize: 22,
                padding: '6px 18px',
                borderRadius: 999,
                border: '2px solid #c7d2fe',
                color: '#3730a3',
              }}
            >
              {chip}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', fontSize: 24, color: '#52525b' }}>
          {site.name} · ritviksaran.dev
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 14,
          background: ACCENT,
          display: 'flex',
        }}
      />
    </div>,
    ogSize,
  );
}

/**
 * Link-preview images for an item with a cover (spec 001, 9.4): the cover replaces
 * the generated card. A page's own openGraph.images takes precedence over its
 * opengraph-image file. Crawlers follow the /media redirect to the image.
 */
export function coverOgImages(cover: CoverImage | null) {
  if (!cover) return undefined;
  return [
    {
      url: cover.path,
      alt: cover.alt,
      ...(cover.width && cover.height && { width: cover.width, height: cover.height }),
    },
  ];
}
