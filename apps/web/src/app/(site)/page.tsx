import Link from 'next/link';
import { AvailabilityBanner } from '@/components/availability-banner';
import { Container } from '@/components/container';
import { PostList } from '@/components/post-card';
import { ProjectCard } from '@/components/project-card';
import { NewsletterCard } from '@/components/newsletter-form';
import { Section } from '@/components/section';
import { SocialLinks } from '@/components/social-links';
import { TagList } from '@/components/tag-list';
import { site } from '@/content/site';
import { getPosts, getProjects } from '@/lib/content';

export default async function HomePage() {
  const [{ items: projects }, { items: posts }] = await Promise.all([
    getProjects({ featured: true, limit: 4 }),
    getPosts({ limit: 3 }),
  ]);

  return (
    <Container>
      <section className="pt-16 pb-6 sm:pt-24">
        <AvailabilityBanner />
        <p className="mt-6 text-sm font-medium text-accent">Hi, I&apos;m {site.name}</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          {site.headline}
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">{site.shortBio}</p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/projects"
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
          >
            See my work
          </Link>
          <Link
            href="/contact"
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:border-accent"
          >
            Get in touch
          </Link>
        </div>
        <div className="mt-8">
          <SocialLinks />
        </div>
      </section>

      <Section title="What I work with">
        <TagList tags={site.skills.flatMap((group) => group.skills)} />
      </Section>

      <Section title="Featured projects" action={{ href: '/projects', label: 'All projects' }}>
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </Section>

      <Section title="Latest writing" action={{ href: '/blog', label: 'All posts' }}>
        <PostList posts={posts} />
      </Section>

      <div className="mt-12">
        <NewsletterCard />
      </div>
    </Container>
  );
}
