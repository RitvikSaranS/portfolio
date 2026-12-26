/** One searchable thing on the site. Kept small: the whole index is downloaded on first search. */
export interface SearchItem {
  kind: 'Project' | 'Post' | 'Technology' | 'Page';
  title: string;
  text: string;
  href: string;
  tags: string[];
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Every word of the query must appear in the title, text or tags. Title matches
 * rank first, then tag matches, keeping the index order (newest first) otherwise.
 */
export function searchItems(items: SearchItem[], query: string, limit = 8): SearchItem[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return items
    .map((item, index) => {
      const title = normalize(item.title);
      const tags = normalize(item.tags.join(' '));
      const all = `${title} ${tags} ${normalize(item.text)}`;
      if (!words.every((word) => all.includes(word))) return null;
      const score =
        words.filter((word) => title.includes(word)).length * 10 +
        words.filter((word) => tags.includes(word)).length * 3 +
        (title.startsWith(words[0]!) ? 5 : 0);
      return { item, score, index };
    })
    .filter((hit) => hit !== null)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((hit) => hit.item);
}
