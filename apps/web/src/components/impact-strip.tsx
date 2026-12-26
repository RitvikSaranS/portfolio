import Link from 'next/link';
import { site } from '@/content/site';

/** The headline numbers, each linked to the work behind it. */
export function ImpactStrip() {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
      {site.impact.map((item) => (
        <li key={item.label} className="bg-background">
          <Link
            href={item.href}
            className="group flex h-full flex-col gap-1 p-4 transition hover:bg-foreground/[0.03] sm:p-5"
          >
            <span className="font-mono text-2xl font-semibold tracking-tight text-foreground group-hover:text-accent sm:text-3xl">
              {item.value}
            </span>
            <span className="text-xs leading-snug text-muted sm:text-sm">{item.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
