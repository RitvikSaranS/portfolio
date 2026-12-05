import Link from 'next/link';
import {
  CATEGORY_GROUP_LABELS,
  type CategoryGroup,
  type CategoryWithCounts,
} from '@portfolio/shared';
import { filterHref, toggleTech, type FilterState } from '@/lib/filters';

/** Technology chips grouped by category group; selecting several narrows the results (AND). */
export function TechFilter({
  pathname,
  state,
  categories,
}: {
  pathname: string;
  state: FilterState;
  categories: CategoryWithCounts[];
}) {
  const groups = (Object.keys(CATEGORY_GROUP_LABELS) as CategoryGroup[])
    .map((group) => ({ group, items: categories.filter((c) => c.group === group) }))
    .filter(({ items }) => items.length > 0);
  if (groups.length === 0) return null;

  return (
    <details className="group rounded-xl border border-border p-4" open={state.tech.length > 0}>
      <summary className="cursor-pointer list-none text-sm font-medium select-none">
        Filter by technology
        {state.tech.length > 0 && <span className="ml-2 text-accent">({state.tech.length})</span>}
        <span className="float-right text-muted transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="mt-4 space-y-3">
        {groups.map(({ group, items }) => (
          <div key={group} className="grid gap-2 sm:grid-cols-[7rem_1fr]">
            <p className="pt-1 text-xs text-muted">{CATEGORY_GROUP_LABELS[group]}</p>
            <ul className="flex flex-wrap gap-2">
              {items.map((category) => {
                const selected = state.tech.includes(category.slug);
                return (
                  <li key={category.slug}>
                    <Link
                      href={filterHref(pathname, toggleTech(state, category.slug))}
                      scroll={false}
                      aria-pressed={selected}
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                        selected
                          ? 'border-accent bg-accent text-background'
                          : 'border-border text-muted hover:border-accent hover:text-accent'
                      }`}
                    >
                      {category.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
