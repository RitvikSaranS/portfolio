import Link from 'next/link';
import type { ProjectTypeCounts } from '@portfolio/shared';
import { filterHref, type FilterState } from '@/lib/filters';

const TABS = [
  { type: undefined, label: 'All', count: 'all' },
  { type: 'professional', label: 'Professional', count: 'professional' },
  { type: 'personal', label: 'Personal', count: 'personal' },
] as const;

export function TypeTabs({
  pathname,
  state,
  counts,
}: {
  pathname: string;
  state: FilterState;
  counts: ProjectTypeCounts;
}) {
  return (
    <nav aria-label="Project type">
      <ul className="flex gap-1 rounded-lg border border-border p-1 text-sm">
        {TABS.map((tab) => {
          const active = state.type === tab.type;
          return (
            <li key={tab.label} className="flex-1">
              <Link
                href={filterHref(pathname, { ...state, type: tab.type })}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-md px-3 py-1.5 text-center transition-colors ${
                  active ? 'bg-foreground text-background' : 'text-muted hover:text-foreground'
                }`}
              >
                {tab.label} <span className="opacity-60">{counts[tab.count]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
