import Link from 'next/link';
import { siteConfig } from '@/lib/site';
import { Container } from './container';

export function SiteHeader({ name }: { name: string }) {
  return (
    <header className="border-b border-border">
      <Container className="flex h-16 items-center justify-between">
        <Link href="/" className="font-semibold tracking-tight hover:text-accent">
          {name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-6 text-sm">
            {siteConfig.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-muted hover:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </header>
  );
}
