import type { Metadata } from 'next';
import { Container } from '@/components/container';
import { JourneyTimeline } from '@/components/journey-timeline';
import { NowList } from '@/components/now-section';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { site } from '@/content/site';
import { getMilestones, getPosts, getProjects } from '@/lib/content';
import { buildJourney } from '@/lib/journey';

export const metadata: Metadata = {
  title: 'Journey',
  description: 'What I have built, written and learned, in order.',
};

export default async function JourneyPage() {
  const [projects, posts, milestones] = await Promise.all([
    getProjects(),
    getPosts(),
    getMilestones(),
  ]);
  const entries = buildJourney({
    projects: projects.items,
    posts: posts.items,
    milestones,
    experience: site.experience,
    education: site.education,
  });

  return (
    <Container>
      <PageHeader title="Journey">What I have built, written and learned, in order.</PageHeader>
      <Section title="Right now" id="now">
        <NowList />
      </Section>
      <Section title="Timeline">
        <JourneyTimeline entries={entries} />
      </Section>
    </Container>
  );
}
