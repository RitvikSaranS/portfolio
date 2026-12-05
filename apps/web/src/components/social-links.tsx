import { site } from '@/content/site';
import { ExternalLink } from './external-link';

/** Email, LinkedIn and GitHub. */
export function SocialLinks() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <li>
        <a href={`mailto:${site.contact.email}`} className="text-sm font-medium hover:text-accent">
          Email
        </a>
      </li>
      <li>
        <ExternalLink href={site.contact.linkedin}>LinkedIn</ExternalLink>
      </li>
      <li>
        <ExternalLink href={site.contact.github}>GitHub</ExternalLink>
      </li>
    </ul>
  );
}
