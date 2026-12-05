/**
 * Reads a post written as Markdown with front matter (the format docs/writing-guide.md
 * asks an AI to produce) into the editor's fields. Only the small subset of YAML that
 * format uses: `key: value`, quoted values, `[a, b]` lists and `- item` lists.
 */
export interface ImportedPost {
  title?: string;
  slug?: string;
  excerpt?: string;
  aiSummary?: string;
  canonicalUrl?: string;
  technologies: string[];
  content: string;
}

const FRONT_MATTER = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

/** Front matter keys, and the other names an AI might use for them. */
const KEYS: Record<string, keyof Omit<ImportedPost, 'content'>> = {
  title: 'title',
  slug: 'slug',
  tldr: 'excerpt',
  excerpt: 'excerpt',
  summary: 'excerpt',
  description: 'excerpt',
  aisummary: 'aiSummary',
  ai_summary: 'aiSummary',
  canonical: 'canonicalUrl',
  canonicalurl: 'canonicalUrl',
  canonical_url: 'canonicalUrl',
  technologies: 'technologies',
  tech: 'technologies',
  tags: 'technologies',
};

function unquote(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    if ((first === '"' || first === "'") && trimmed.endsWith(first)) {
      const inner = trimmed.slice(1, -1);
      return first === '"'
        ? inner.replace(/\\"/g, '"').replace(/\\n/g, '\n')
        : inner.replace(/''/g, "'");
    }
  }
  return trimmed;
}

function inlineList(value: string): string[] {
  return value
    .trim()
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map(unquote)
    .filter(Boolean);
}

function parseFrontMatter(block: string): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  const lines = block.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const match = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(lines[i]!);
    if (!match) continue;
    const key = match[1]!.toLowerCase();
    const raw = match[2]!.trim();
    if (raw === '' || raw === '|' || raw === '>' || raw === '>-' || raw === '|-') {
      // A `- item` list, or an indented block of text.
      const items: string[] = [];
      const text: string[] = [];
      while (i + 1 < lines.length && /^(\s+|-\s)/.test(lines[i + 1]!)) {
        const next = lines[++i]!;
        const item = /^\s*-\s+(.*)$/.exec(next);
        if (item && raw === '') items.push(unquote(item[1]!));
        else text.push(next.trim());
      }
      result[key] = items.length ? items : text.join(raw.startsWith('|') ? '\n' : ' ').trim();
    } else if (raw.startsWith('[')) {
      result[key] = inlineList(raw);
    } else {
      result[key] = unquote(raw);
    }
  }
  return result;
}

export function parsePostMarkdown(source: string): ImportedPost {
  const match = FRONT_MATTER.exec(source);
  const fields = match ? parseFrontMatter(match[1]!) : {};
  let content = (match ? source.slice(match[0].length) : source).replace(/\r\n/g, '\n');

  const post: ImportedPost = { technologies: [], content: '' };
  for (const [key, value] of Object.entries(fields)) {
    const target = KEYS[key];
    if (!target) continue;
    if (target === 'technologies') {
      post.technologies = Array.isArray(value) ? value : inlineList(value);
    } else {
      post[target] = Array.isArray(value) ? value.join(' ') : value;
    }
  }

  // The page shows the title itself, so a leading "# Title" is taken out of the body.
  const heading = /^\s*#\s+(.+?)\s*#*\s*\n/.exec(content);
  if (heading) {
    post.title ??= heading[1];
    content = content.slice(heading[0].length);
  }
  post.content = content.trim() + '\n';
  return post;
}

/** Matches technology names from the front matter to categories, by name or slug. */
export function matchTechnologies<C extends { id: number; name: string; slug: string }>(
  names: string[],
  categories: C[],
): { ids: number[]; unknown: string[] } {
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9+#]/g, '');
  const ids: number[] = [];
  const unknown: string[] = [];
  for (const name of names) {
    const key = normalize(name);
    const found = categories.find(
      (category) => normalize(category.name) === key || normalize(category.slug) === key,
    );
    if (found) {
      if (!ids.includes(found.id)) ids.push(found.id);
    } else {
      unknown.push(name);
    }
  }
  return { ids, unknown };
}
