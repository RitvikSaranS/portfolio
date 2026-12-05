import GithubSlugger from 'github-slugger';

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** Strips inline Markdown so the text matches what rehype-slug sees. */
function plainText(markdown: string): string {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`]/g, '')
    .replace(/\s+#+\s*$/, '')
    .trim();
}

/**
 * H2/H3 headings with the same ids rehype-slug gives them (github-slugger, counted
 * across every heading level in document order), for the table of contents.
 */
export function extractHeadings(markdown: string): TocHeading[] {
  const slugger = new GithubSlugger();
  const headings: TocHeading[] = [];
  let fence: string | null = null;

  for (const line of markdown.split('\n')) {
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      continue;
    }
    if (fence) continue;

    const heading = /^\s{0,3}(#{1,6})\s+(.+)$/.exec(line);
    if (!heading) continue;
    const text = plainText(heading[2]);
    const id = slugger.slug(text);
    const level = heading[1].length;
    if (level === 2 || level === 3) headings.push({ id, text, level });
  }
  return headings;
}

/** Posts and case studies show a table of contents from this many headings. */
export const TOC_MIN_HEADINGS = 3;
