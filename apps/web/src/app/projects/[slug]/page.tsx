import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { ExternalLink } from '@/components/external-link';
import { Markdown } from '@/components/markdown';
import { TagList } from '@/components/tag-list';
import { getProject, getProjects } from '@/lib/content';
import { formatDateRange } from '@/lib/format';

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata(props: PageProps<'/projects/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params;
  const project = await getProject(slug);
  return project ? { title: project.title, description: project.summary } : {};
}

async function ProjectDetails({ params }: Pick<PageProps<'/projects/[slug]'>, 'params'>) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const dates = formatDateRange(project.startedAt, project.endedAt);

  return (
    <article>
      <header className="pt-14 pb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{project.title}</h1>
        <p className="mt-4 text-lg text-muted">{project.summary}</p>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          {project.role && (
            <div>
              <dt className="text-muted">Role</dt>
              <dd className="font-medium">{project.role}</dd>
            </div>
          )}
          {dates && (
            <div>
              <dt className="text-muted">Timeline</dt>
              <dd className="font-medium">{dates}</dd>
            </div>
          )}
        </dl>
        <div className="mt-6">
          <TagList tags={project.categories.map((category) => category.name)} />
        </div>
        {(project.liveUrl || project.repoUrl) && (
          <div className="mt-6 flex gap-5">
            {project.liveUrl && <ExternalLink href={project.liveUrl}>Live site</ExternalLink>}
            {project.repoUrl && <ExternalLink href={project.repoUrl}>Source code</ExternalLink>}
          </div>
        )}
      </header>
      {project.content && (
        <div className="border-t border-border pt-8">
          <Markdown content={project.content} />
        </div>
      )}
    </article>
  );
}

export default function ProjectPage(props: PageProps<'/projects/[slug]'>) {
  return (
    <Container>
      <Link href="/projects" className="mt-8 inline-block text-sm text-muted hover:text-accent">
        ← All projects
      </Link>
      <Suspense fallback={<p className="py-14 text-muted">Loading project…</p>}>
        <ProjectDetails params={props.params} />
      </Suspense>
    </Container>
  );
}
