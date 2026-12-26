import Link from 'next/link';
import { site } from '@/content/site';

function formatMonth(value: string): string {
  const [year, month] = value.split('-').map(Number);
  return new Date(Date.UTC(year!, (month ?? 1) - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "Now": what I'm building, writing and exploring at the moment (content/site.ts). */
export function NowList() {
  return (
    <div>
      <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
        {site.now.items.map((item) => (
          <li key={item.label} className="flex flex-col gap-1 p-4 sm:flex-row sm:gap-6 sm:p-5">
            <span className="w-24 shrink-0 font-mono text-xs tracking-wider text-accent uppercase sm:pt-0.5">
              {item.label}
            </span>
            {item.href ? (
              <Link href={item.href} className="text-sm hover:text-accent sm:text-base">
                {item.text} <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <span className="text-sm sm:text-base">{item.text}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 font-mono text-xs text-muted">Updated {formatMonth(site.now.updated)}</p>
    </div>
  );
}

/** A small status pill for the hero, pointing at the Now section. */
export function NowPill() {
  const first = site.now.items[0];
  if (!first) return null;
  return (
    <a
      href="#now"
      className="inline-flex max-w-full items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-medium hover:border-accent"
    >
      <span className="relative flex size-2 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      <span className="truncate">
        Now: {first.label.toLowerCase()} {first.text.split(':')[0]?.toLowerCase()}
      </span>
      <span aria-hidden="true">↓</span>
    </a>
  );
}
