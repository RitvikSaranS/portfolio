import Link from 'next/link';
import type { CategoryRef } from '@portfolio/shared';

/** Technology chips linking to /tech/[slug]. */
export function CategoryList({
  categories,
  size = 'sm',
}: {
  categories: CategoryRef[];
  size?: 'xs' | 'sm';
}) {
  if (categories.length === 0) return null;
  const text = size === 'xs' ? 'text-[11px] px-2' : 'text-xs px-2.5';
  return (
    <ul className="relative z-10 flex flex-wrap gap-2">
      {categories.map((category) => (
        <li key={category.slug}>
          <Link
            href={`/tech/${category.slug}`}
            className={`rounded-full border border-border py-0.5 text-muted transition-colors hover:border-accent hover:text-accent ${text}`}
          >
            {category.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
