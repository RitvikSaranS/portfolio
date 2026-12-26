import Link from 'next/link';
import { Container } from '@/components/container';
import { ImpactStrip } from '@/components/impact-strip';
import { NewsletterCard } from '@/components/newsletter-form';
import { NowList, NowPill } from '@/components/now-section';
import { PostList } from '@/components/post-card';
import { ProjectCard } from '@/components/project-card';
import { Section } from '@/components/section';
import { SocialLinks } from '@/components/social-links';
import { SkillGroups } from '@/components/skill-groups';
import { site } from '@/content/site';
import { getCategories, getPosts, getProjects } from '@/lib/content';

export default async function HomePage() {
  const [{ items: projects }, { items: posts }, categories] = await Promise.all([
    getProjects({ featured: true, limit: 4 }),
    getPosts({ limit: 3 }),
    getCategories(),
  ]);

  return (
    <Container>
      <section className="pt-14 pb-6 sm:pt-20">
        <NowPill />
        <p className="mt-8 font-mono text-xs tracking-wider text-accent uppercase sm:text-sm">
          {site.name} · {site.headline.replaceAll(' • ', ' · ')}
        </p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-6xl">
          {site.hook}
        </h1>
        <p className="mt-5 max-w-2xl text-base text-muted sm:text-lg">{site.shortBio}</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/projects"
            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
          >
            See my work
          </Link>
          <Link
            href="/about"
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:border-accent"
          >
            About me
          </Link>
        </div>
        <div className="mt-8">
          <SocialLinks />
        </div>
      </section>

      <div className="mt-6">
        <ImpactStrip />
      </div>

      <Section title="Featured projects" action={{ href: '/projects', label: 'All projects' }}>
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </Section>

      <Section title="Now" id="now" action={{ href: '/journey', label: 'Full journey' }}>
        <NowList />
      </Section>

      <Section title="Latest writing" action={{ href: '/blog', label: 'All posts' }}>
        <PostList posts={posts} />
      </Section>

      <Section title="What I work with">
        <SkillGroups groups={site.skills} categories={categories} />
      </Section>

      <div className="mt-12">
        <NewsletterCard />
      </div>
    </Container>
  );
}
