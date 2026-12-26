import Link from 'next/link';
import { site } from '@/content/site';
import { getResumeInfo } from '@/lib/content';
import { siteConfig } from '@/lib/site';
import { Container } from './container';
import { SearchDialog } from './search-dialog';
import { ThemeToggle } from './theme-toggle';

export async function SiteHeader() {
  const resume = await getResumeInfo();
  return (
    <header className="border-b border-border">
      <Container className="relative flex h-16 items-center justify-between gap-4">
        <Link href="/" className="font-semibold tracking-tight hover:text-accent">
          {site.name}
        </Link>

        {/* Wide screens: links in a row. */}
        <nav aria-label="Main" className="hidden items-center gap-6 sm:flex">
          <ul className="flex gap-6 text-sm">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-muted hover:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {resume.available && (
            // A plain link: /resume redirects to the PDF, which the router can't render.
            <a
              href="/resume"
              target="_blank"
              rel="noopener"
              className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent"
            >
              Resume
            </a>
          )}
          <SearchDialog />
          <ThemeToggle />
        </nav>

        {/* Phones: a disclosure menu that works without JavaScript. */}
        <div className="flex items-center gap-2 sm:hidden">
          <SearchDialog />
          <ThemeToggle />
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
              Menu
              <span aria-hidden="true" className="transition group-open:rotate-180">
                ▾
              </span>
            </summary>
            <nav
              aria-label="Main"
              className="absolute inset-x-4 top-14 z-40 rounded-xl border border-border bg-background p-2 shadow-lg"
            >
              <ul className="flex flex-col text-sm">
                {siteConfig.nav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded-md px-3 py-2.5 hover:bg-foreground/5"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                {resume.available && (
                  <li>
                    <a
                      href="/resume"
                      target="_blank"
                      rel="noopener"
                      className="block rounded-md px-3 py-2.5 font-medium text-accent hover:bg-foreground/5"
                    >
                      Resume
                    </a>
                  </li>
                )}
              </ul>
            </nav>
          </details>
        </div>
      </Container>
    </header>
  );
}
