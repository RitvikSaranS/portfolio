import type { ReactNode } from 'react';
import { TOC_MIN_HEADINGS, type TocHeading } from '@/lib/markdown/headings';
import { TocInline, TocSidebar } from './table-of-contents';

/**
 * Article layout: content in a readable column, plus "On this page" when there
 * are enough headings (a sidebar from 1280 px, a collapsible box below).
 */
export function WithToc({
  headings,
  header,
  children,
}: {
  headings: TocHeading[];
  header: ReactNode;
  children: ReactNode;
}) {
  const showToc = headings.length >= TOC_MIN_HEADINGS;
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-12">
      <div className="min-w-0">
        {header}
        {showToc && <TocInline headings={headings} />}
        {children}
      </div>
      {showToc && (
        <aside className="hidden xl:block">
          <TocSidebar headings={headings} />
        </aside>
      )}
    </div>
  );
}
