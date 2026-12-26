import Link from 'next/link';
import type { ReactNode } from 'react';

interface SectionProps {
  title: string;
  /** Anchor for in-page links, e.g. #now. */
  id?: string;
  /** Optional "see all" link shown next to the title. */
  action?: { href: string; label: string };
  children: ReactNode;
}

export function Section({ title, id, action, children }: SectionProps) {
  return (
    <section id={id} className="scroll-mt-6 py-10">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {action && (
          <Link href={action.href} className="text-sm text-muted hover:text-accent">
            {action.label} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
