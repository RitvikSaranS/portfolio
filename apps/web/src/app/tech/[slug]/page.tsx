import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CATEGORY_GROUP_LABELS } from '@portfolio/shared';
import { Container } from '@/components/container';
import { PageHeader } from '@/components/page-header';
import { PostList } from '@/components/post-card';
import { ProjectCard } from '@/components/project-card';
import { Section } from '@/components/section';
import { site } from '@/content/site';
import { getCategories, getPosts, getProjects } from '@/lib/content';

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

async function findCategory(slug: string) {
  return (await getCategories()).find((category) => category.slug === slug) ?? null;
}

export async function generateMetadata(props: PageProps<'/tech/[slug]'>): Promise<Metadata> {
  const category = await findCategory((await props.params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: `Projects and writing by ${site.name} that use ${category.name}.`,
    alternates: { canonical: `/tech/${category.slug}` },
  };
}

async function TechDetails({ params }: Pick<PageProps<'/tech/[slug]'>, 'params'>) {
  const { slug } = await params;
  const category = await findCategory(slug);
  if (!category) notFound();
  const [projects, posts] = await Promise.all([
    getProjects({ tech: [slug] }),
    getPosts({ tech: [slug] }),
  ]);

  return (
    <>
      <PageHeader title={category.name}>
        {CATEGORY_GROUP_LABELS[category.group]} · {category.projectCount}{' '}
        {category.projectCount === 1 ? 'project' : 'projects'} · {category.postCount}{' '}
        {category.postCount === 1 ? 'post' : 'posts'}
      </PageHeader>
      {projects.items.length > 0 && (
        <Section title="Projects using it">
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.items.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </div>
        </Section>
      )}
      {posts.items.length > 0 && (
        <Section title="Posts about it">
          <PostList posts={posts.items} />
        </Section>
      )}
    </>
  );
}

export default function TechPage(props: PageProps<'/tech/[slug]'>) {
  return (
    <Container>
      <Link href="/projects" className="mt-8 inline-block text-sm text-muted hover:text-accent">
        ← All projects
      </Link>
      <Suspense fallback={<p className="py-14 text-muted">Loading…</p>}>
        <TechDetails params={props.params} />
      </Suspense>
    </Container>
  );
}
