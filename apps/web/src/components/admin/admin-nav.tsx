'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/views', label: 'Views' },
  { href: '/admin/projects', label: 'Projects' },
  { href: '/admin/posts', label: 'Posts' },
  { href: '/admin/categories', label: 'Technologies' },
  { href: '/admin/milestones', label: 'Milestones' },
  { href: '/admin/media', label: 'Media' },
  { href: '/admin/subscribers', label: 'Subscribers' },
  { href: '/admin/settings', label: 'Resume' },
  { href: '/admin/security', label: 'Security' },
];

/** Highlights the current section. Wrap in <Suspense> with AdminNavLinks as the fallback. */
export function AdminNav() {
  return <AdminNavLinks pathname={usePathname()} />;
}

export function AdminNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin">
      <ul className="flex flex-wrap gap-1 md:flex-col">
        {ITEMS.map((item) => {
          const active =
            item.href === '/admin'
              ? pathname === '/admin'
              : Boolean(pathname?.startsWith(item.href));
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-md px-3 py-1.5 text-sm ${
                  active
                    ? 'bg-accent/10 font-medium text-accent'
                    : 'text-muted hover:text-foreground'
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
