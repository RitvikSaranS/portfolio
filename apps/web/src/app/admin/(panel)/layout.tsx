import Link from 'next/link';
import { Suspense } from 'react';
import type { Me } from '@portfolio/shared';
import { AdminNav, AdminNavLinks } from '@/components/admin/admin-nav';
import { adminFetch } from '@/lib/admin/api';
import { signOut } from '@/lib/admin/actions';

/** The signed-in admin's frame. Every page below reads the session, so all of it is dynamic. */
export default function PanelLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b border-border md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex h-full flex-col gap-6 p-4 md:sticky md:top-0 md:max-h-screen">
          <Link href="/" className="font-semibold tracking-tight hover:text-accent">
            ← Website
          </Link>
          <Suspense fallback={<AdminNavLinks pathname={null} />}>
            <AdminNav />
          </Suspense>
          <Suspense>
            <Account />
          </Suspense>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-8 md:px-10">
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

async function Account() {
  const me = await adminFetch<Me>('/auth/me');
  return (
    <form action={signOut.bind(null, false)} className="mt-auto flex flex-col gap-2 text-sm">
      <span className="text-muted">Signed in as {me.username}</span>
      <button type="submit" className="text-left font-medium hover:text-accent">
        Sign out
      </button>
    </form>
  );
}
