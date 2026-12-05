'use client';

import { useEffect, useState } from 'react';
import type { TocHeading } from '@/lib/markdown/headings';

function useActiveHeading(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    // The active section is the last heading that has scrolled past the top fifth of the screen.
    const observer = new IntersectionObserver(
      () => {
        const line = window.innerHeight * 0.2;
        let current: string | null = elements[0].id;
        for (const element of elements) {
          if (element.getBoundingClientRect().top <= line) current = element.id;
        }
        setActive(current);
      },
      { rootMargin: '0px 0px -80% 0px', threshold: [0, 1] },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

function TocLinks({ headings, active }: { headings: TocHeading[]; active: string | null }) {
  return (
    <ul className="space-y-1.5 text-sm">
      {headings.map((heading) => (
        <li key={heading.id} className={heading.level === 3 ? 'pl-3' : undefined}>
          <a
            href={`#${heading.id}`}
            aria-current={active === heading.id ? 'location' : undefined}
            className={`block border-l-2 py-0.5 pl-3 transition-colors ${
              active === heading.id
                ? 'border-accent text-foreground'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** "On this page": a sticky sidebar on wide screens. */
export function TocSidebar({ headings }: { headings: TocHeading[] }) {
  const active = useActiveHeading(headings.map((heading) => heading.id));
  return (
    <nav
      aria-label="On this page"
      className="sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto"
    >
      <p className="mb-3 text-xs font-semibold tracking-wider text-muted uppercase">On this page</p>
      <TocLinks headings={headings} active={active} />
    </nav>
  );
}

/** "On this page": a collapsible box under the title on smaller screens. */
export function TocInline({ headings }: { headings: TocHeading[] }) {
  return (
    <details className="mb-8 rounded-xl border border-border p-4 xl:hidden">
      <summary className="cursor-pointer text-sm font-medium">On this page</summary>
      <nav aria-label="On this page" className="mt-3">
        <TocLinks headings={headings} active={null} />
      </nav>
    </details>
  );
}
