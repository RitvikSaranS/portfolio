import Link from 'next/link';
import { site } from '@/content/site';

/** "Open to opportunities" banner, switched on in content/site.ts. */
export function AvailabilityBanner() {
  if (!site.availability.open) return null;
  return (
    <Link
      href="/contact"
      className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-medium hover:border-accent"
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      {site.availability.text}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
