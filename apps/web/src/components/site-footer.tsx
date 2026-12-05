import { site } from '@/content/site';
import { Container } from './container';
import { SocialLinks } from './social-links';

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border py-10">
      <Container className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">© {site.name}. Built with Next.js and NestJS.</p>
        <SocialLinks />
      </Container>
    </footer>
  );
}
