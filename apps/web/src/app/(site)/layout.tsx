import { Suspense } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { ViewBeacon } from '@/components/view-beacon';

/** The public website's frame. The admin has its own. */
export default function SiteLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      {/* It reads the URL, which dynamic routes only know at request time. */}
      <Suspense fallback={null}>
        <ViewBeacon />
      </Suspense>
    </>
  );
}
