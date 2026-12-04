import type { Metadata } from 'next';
import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { ProjectCard } from '@/components/project-card';
import { getProjects } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Things I have designed and built, with case studies.',
};

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <Container>
      <PageHeader title="Projects">
        Things I&apos;ve designed and built. Open any project for the full case study.
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        {projects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
    </Container>
  );
}
