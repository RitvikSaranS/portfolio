'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

/** Pages that are not part of the public site's reading. */
const SKIP = /^\/(preview|newsletter)(\/|$)/;

/**
 * Counts a page view: path, plus the referring site on the first page of a visit.
 * No cookies and no identifiers; the API keeps per-day totals only.
 */
export function ViewBeacon() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (!pathname || SKIP.test(pathname) || navigator.webdriver) return;
    const referrer = first.current ? document.referrer : '';
    first.current = false;
    const body = new Blob([JSON.stringify({ path: pathname, referrer })], {
      type: 'application/json',
    });
    navigator.sendBeacon?.('/api/views', body);
  }, [pathname]);

  return null;
}
