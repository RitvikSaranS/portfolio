import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Suspense } from 'react';
import { Container } from '@/components/container';
import { ProjectArticle } from '@/components/reading/project-article';
import { getProject, getProjects, getRedirect } from '@/lib/content';
import { coverOgImages } from '@/lib/og';

export async function generateStaticParams() {
  const { items } = await getProjects();
  return items.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata(props: PageProps<'/projects/[slug]'>): Promise<Metadata> {
  const { slug } = await props.params;
  const project = await getProject(slug);
  if (!project) return {};
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: 'article',
      title: project.title,
      description: project.summary,
      images: coverOgImages(project.coverImage),
    },
  };
}

async function ProjectDetails({ params }: Pick<PageProps<'/projects/[slug]'>, 'params'>) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) {
    const renamed = await getRedirect('project', slug);
    if (renamed) permanentRedirect(`/projects/${renamed}`);
    notFound();
  }

  return <ProjectArticle project={project} />;
}

export default function ProjectPage(props: PageProps<'/projects/[slug]'>) {
  return (
    <Container className="xl:max-w-6xl">
      <Link href="/projects" className="mt-8 inline-block text-sm text-muted hover:text-accent">
        ← All projects
      </Link>
      <Suspense fallback={<p className="py-14 text-muted">Loading project…</p>}>
        <ProjectDetails params={props.params} />
      </Suspense>
    </Container>
  );
}
