import Link from 'next/link';

interface TagListProps {
  tags: string[];
  /** When set, each tag links to `${hrefPrefix}/${tag}`. */
  hrefPrefix?: string;
}

export function TagList({ tags, hrefPrefix }: TagListProps) {
  if (tags.length === 0) return null;
  const className =
    'rounded-full border border-border px-2.5 py-0.5 text-xs text-muted transition-colors';

  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag}>
          {hrefPrefix ? (
            <Link
              href={`${hrefPrefix}/${encodeURIComponent(tag)}`}
              className={`${className} hover:border-accent hover:text-accent`}
            >
              {tag}
            </Link>
          ) : (
            <span className={className}>{tag}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
