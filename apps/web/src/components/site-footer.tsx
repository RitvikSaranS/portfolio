import { site } from '@/content/site';
import { Container } from './container';
import { NewsletterForm } from './newsletter-form';
import { SocialLinks } from './social-links';

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border py-10">
      <Container className="flex flex-col gap-8">
        <div className="max-w-md">
          <p className="mb-2 text-sm font-medium">New posts by email</p>
          <NewsletterForm compact />
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            © {site.name}. Built with Next.js and NestJS. ·{' '}
            <a href="/rss.xml" className="hover:text-accent">
              RSS
            </a>
          </p>
          <SocialLinks />
        </div>
      </Container>
    </footer>
  );
}
