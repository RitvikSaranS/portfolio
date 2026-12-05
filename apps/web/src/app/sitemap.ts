import type { MetadataRoute } from 'next';
import { getPosts, getProjects } from '@/lib/content';
import { siteConfig } from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts] = await Promise.all([getProjects(), getPosts()]);
  const url = (path: string) => `${siteConfig.url}${path}`;

  return [
    { url: url('/') },
    { url: url('/projects') },
    { url: url('/blog') },
    { url: url('/about') },
    { url: url('/contact') },
    ...projects.map((project) => ({ url: url(`/projects/${project.slug}`) })),
    ...posts.map((post) => ({
      url: url(`/blog/${post.slug}`),
      lastModified: post.publishedAt ?? undefined,
    })),
  ];
}
