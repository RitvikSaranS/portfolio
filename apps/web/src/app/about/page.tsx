import type { Metadata } from 'next';
import { Container } from '@/components/container';
import { Markdown } from '@/components/markdown';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { SocialLinks } from '@/components/social-links';
import { TagList } from '@/components/tag-list';
import { site } from '@/content/site';
import { formatMonthRange } from '@/lib/format';

export const metadata: Metadata = {
  title: 'About',
  description: site.shortBio,
};

export default function AboutPage() {
  return (
    <Container>
      <PageHeader title="About me">{site.shortBio}</PageHeader>

      {/* The long bio brings its own headings, so it is not wrapped in a titled Section. */}
      <div className="py-6">
        <Markdown content={site.longBio} />
      </div>

      <Section title="Experience">
        <ol className="space-y-10 border-l border-border pl-6">
          {site.experience.map((experience) => (
            <li key={experience.company} className="relative">
              <span className="absolute top-1.5 -left-[29px] size-2.5 rounded-full bg-accent" />
              <h3 className="font-semibold">{experience.company}</h3>
              <p className="text-xs text-muted">{experience.location}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {experience.roles.map((role) => (
                  <li key={role.title} className="flex flex-wrap justify-between gap-x-4">
                    <span className="font-medium">{role.title}</span>
                    <span className="text-muted">{formatMonthRange(role.start, role.end)}</span>
                  </li>
                ))}
              </ul>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
                {experience.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Skills">
        <dl className="space-y-4">
          {site.skills.map((group) => (
            <div key={group.label} className="grid gap-2 sm:grid-cols-[10rem_1fr]">
              <dt className="text-sm font-medium">{group.label}</dt>
              <dd>
                <TagList tags={[...group.skills]} />
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Get in touch">
        <SocialLinks />
      </Section>
    </Container>
  );
}
