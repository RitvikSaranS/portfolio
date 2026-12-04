import type { Profile } from '@portfolio/shared';
import { ExternalLink } from './external-link';

/** Contact and social links, skipping any the profile leaves empty. */
export function SocialLinks({ profile }: { profile: Profile }) {
  const links = [
    { label: 'GitHub', href: profile.githubUrl },
    { label: 'LinkedIn', href: profile.linkedinUrl },
    { label: 'X / Twitter', href: profile.twitterUrl },
    { label: 'Resume', href: profile.resumeUrl },
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));

  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2">
      {profile.email && (
        <li>
          <a href={`mailto:${profile.email}`} className="text-sm font-medium hover:text-accent">
            {profile.email}
          </a>
        </li>
      )}
      {links.map((link) => (
        <li key={link.label}>
          <ExternalLink href={link.href}>{link.label}</ExternalLink>
        </li>
      ))}
    </ul>
  );
}
