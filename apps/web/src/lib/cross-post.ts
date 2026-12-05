/**
 * Markdown ready to paste into Medium or Hashnode (S7): site-relative links and
 * images become absolute, and a footer points back to the original.
 * Set the canonical URL there to this post's URL, so search engines credit this site.
 */
export function toCrossPostMarkdown(
  post: { title: string; content: string; url: string },
  siteUrl: string,
): string {
  const absolute = post.content.replace(/(\]\()(\/(?!\/))/g, `$1${siteUrl}/`);
  return `# ${post.title}\n\n${absolute}\n\n---\n\n*Originally published at [${new URL(siteUrl).host}](${post.url}).*\n`;
}
