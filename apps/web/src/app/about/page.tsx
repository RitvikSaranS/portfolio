import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Container } from '@/components/container';
import { Markdown } from '@/components/markdown';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { SocialLinks } from '@/components/social-links';
import { TagList } from '@/components/tag-list';
import { getProfile } from '@/lib/content';
import { formatDateRange } from '@/lib/format';

export const metadata: Metadata = {
  title: 'About',
};

export default async function AboutPage() {
  const profile = await getProfile();
  if (!profile) notFound();

  return (
    <Container>
      <PageHeader title="About me">{profile.shortBio}</PageHeader>

      {/* The long bio brings its own headings, so it is not wrapped in a titled Section. */}
      {profile.longBio && (
        <div className="py-6">
          <Markdown content={profile.longBio} />
        </div>
      )}

      {profile.experiences.length > 0 && (
        <Section title="Experience">
          <ol className="space-y-8 border-l border-border pl-6">
            {profile.experiences.map((experience) => (
              <li key={`${experience.company}-${experience.startDate}`} className="relative">
                <span className="absolute top-1.5 -left-[29px] size-2.5 rounded-full bg-accent" />
                <p className="text-xs text-muted">
                  {formatDateRange(experience.startDate, experience.endDate)}
                </p>
                <h3 className="mt-1 font-semibold">
                  {experience.role} · {experience.company}
                </h3>
                <p className="mt-1 text-sm text-muted">{experience.summary}</p>
                {experience.highlights.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                    {experience.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {profile.skills.length > 0 && (
        <Section title="Skills">
          <TagList tags={profile.skills} />
        </Section>
      )}

      <Section title="Get in touch">
        <SocialLinks profile={profile} />
      </Section>
    </Container>
  );
}
