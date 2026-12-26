import type { MetadataRoute } from 'next';
import { getCategories, getPosts, getProjects } from '@/lib/content';
import { siteConfig } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts, categories] = await Promise.all([
    getProjects(),
    getPosts(),
    getCategories(),
  ]);
  const url = (path: string) => `${siteConfig.url}${path}`;

  return [
    { url: url('/') },
    { url: url('/projects') },
    { url: url('/blog') },
    { url: url('/journey') },
    { url: url('/about') },
    { url: url('/contact') },
    ...projects.items.map((project) => ({
      url: url(`/projects/${project.slug}`),
      lastModified: project.publishedAt ?? undefined,
    })),
    ...posts.items.map((post) => ({
      url: url(`/blog/${post.slug}`),
      lastModified: post.publishedAt ?? undefined,
    })),
    ...categories.map((category) => ({ url: url(`/tech/${category.slug}`) })),
  ];
}
