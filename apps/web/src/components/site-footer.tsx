import type { Profile } from '@portfolio/shared';
import { Container } from './container';
import { SocialLinks } from './social-links';

export function SiteFooter({ profile }: { profile: Profile | null }) {
  return (
    <footer className="mt-20 border-t border-border py-10">
      <Container className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          © {profile?.name ?? 'Portfolio'}. Built with Next.js and NestJS.
        </p>
        {profile && <SocialLinks profile={profile} />}
      </Container>
    </footer>
  );
}
