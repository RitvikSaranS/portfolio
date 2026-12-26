import { getCategories, getPosts, getProjects } from '@/lib/content';
import type { SearchItem } from '@/lib/search';
import { siteConfig } from '@/lib/site';

function plural(count: number, word: string): string {
  return count === 0 ? '' : `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** Everything the Ctrl/⌘+K search can find: live projects, posts and technologies, plus the main pages. */
export async function GET() {
  const [projects, posts, categories] = await Promise.all([
    getProjects(),
    getPosts(),
    getCategories(),
  ]);

  const items: SearchItem[] = [
    ...projects.items.map((project) => ({
      kind: 'Project' as const,
      title: project.title,
      text: project.summary,
      href: `/projects/${project.slug}`,
      tags: project.categories.map((category) => category.name),
    })),
    ...posts.items.map((post) => ({
      kind: 'Post' as const,
      title: post.title,
      text: post.excerpt,
      href: `/blog/${post.slug}`,
      tags: post.categories.map((category) => category.name),
    })),
    ...categories.map((category) => ({
      kind: 'Technology' as const,
      title: category.name,
      text: [plural(category.projectCount, 'project'), plural(category.postCount, 'post')]
        .filter(Boolean)
        .join(', '),
      href: `/tech/${category.slug}`,
      tags: [],
    })),
    ...siteConfig.nav.map((page) => ({
      kind: 'Page' as const,
      title: page.label,
      text: '',
      href: page.href,
      tags: [],
    })),
  ];

  return Response.json(items, {
    headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
  });
}
