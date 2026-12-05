import type { Metadata } from 'next';
import { AvailabilityBanner } from '@/components/availability-banner';
import { Container } from '@/components/container';
import { CopyButton } from '@/components/copy-button';
import { PageHeader } from '@/components/page-header';
import { site } from '@/content/site';

export const metadata: Metadata = {
  title: 'Contact',
  description: `Get in touch with ${site.name}: email, LinkedIn or GitHub.`,
};

const channels = [
  {
    label: 'LinkedIn',
    href: site.contact.linkedin,
    detail: site.contact.linkedin.replace('https://www.', ''),
  },
  {
    label: 'GitHub',
    href: site.contact.github,
    detail: site.contact.github.replace('https://', ''),
  },
];

export default function ContactPage() {
  return (
    <Container className="max-w-2xl">
      <PageHeader title="Get in touch">
        Hiring, collaborating, or just want to talk engineering? Email is the fastest way to reach
        me.
      </PageHeader>
      <AvailabilityBanner />

      <ul className="mt-10 divide-y divide-border rounded-xl border border-border">
        <li className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">Email</p>
            <a
              href={`mailto:${site.contact.email}`}
              className="mt-1 block text-lg font-medium break-all hover:text-accent"
            >
              {site.contact.email}
            </a>
          </div>
          <CopyButton value={site.contact.email} />
        </li>
        {channels.map((channel) => (
          <li key={channel.label} className="p-5">
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">
              {channel.label}
            </p>
            <a
              href={channel.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 block text-lg font-medium hover:text-accent"
            >
              {channel.detail} ↗
            </a>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm text-muted">
        Based in {site.location}. I usually reply within a day or two.
      </p>
    </Container>
  );
}
