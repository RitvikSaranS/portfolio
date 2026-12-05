import { site } from '@/content/site';
import { getPosts } from '@/lib/content';
import { siteConfig } from '@/lib/site';

const FEED_SIZE = 20;

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/** RSS 2.0 feed of the latest live posts (spec 001, S6). */
export async function GET() {
  const { items } = await getPosts({ limit: FEED_SIZE });
  const link = (path: string) => `${siteConfig.url}${path}`;

  const entries = items
    .map(
      (post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link(`/blog/${post.slug}`)}</link>
      <guid isPermaLink="true">${link(`/blog/${post.slug}`)}</guid>
      <description>${escapeXml(post.excerpt)}</description>
${post.publishedAt ? `      <pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate>\n` : ''}${post.categories
        .map((category) => `      <category>${escapeXml(category.name)}</category>`)
        .join('\n')}
    </item>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(site.name)} · Blog</title>
    <link>${link('/blog')}</link>
    <description>${escapeXml(site.shortBio)}</description>
    <language>en</language>
    <atom:link href="${link('/rss.xml')}" rel="self" type="application/rss+xml" />
${entries}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
  });
}
