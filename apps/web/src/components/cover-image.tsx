import type { CoverImage as Cover } from '@portfolio/shared';

/**
 * A cover image. Plain <img>: /media/* redirects to a short-lived S3 URL, and the
 * stored dimensions reserve its space so the page doesn't jump while it loads.
 */
export function CoverImage({
  cover,
  className = '',
  priority = false,
}: {
  cover: Cover;
  className?: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- see above
    <img
      src={cover.path}
      alt={cover.alt}
      width={cover.width ?? undefined}
      height={cover.height ?? undefined}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={`h-auto w-full rounded-xl border border-border bg-foreground/5 object-cover ${className}`}
    />
  );
}
