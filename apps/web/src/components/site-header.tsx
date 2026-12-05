import Link from 'next/link';
import { site } from '@/content/site';
import { getResumeInfo } from '@/lib/content';
import { siteConfig } from '@/lib/site';
import { Container } from './container';

export async function SiteHeader() {
  const resume = await getResumeInfo();
  return (
    <header className="border-b border-border">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="font-semibold tracking-tight hover:text-accent">
          {site.name}
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6">
          <ul className="flex gap-4 text-sm sm:gap-6">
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
              className="hidden rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent sm:inline-block"
            >
              Resume
            </a>
          )}
        </nav>
      </Container>
    </header>
  );
}
