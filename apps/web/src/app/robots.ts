import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Private or one-off pages; each also sends noindex.
      disallow: ['/admin', '/preview', '/newsletter', '/api', '/internal'],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
