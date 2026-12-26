'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  JOURNEY_GROUPS,
  formatJourneyDate,
  type JourneyEntry,
  type JourneyGroup,
} from '@/lib/journey';

const DOT: Record<JourneyGroup, string> = {
  projects: 'bg-accent',
  writing: 'bg-emerald-500',
  milestones: 'bg-amber-500',
};

/**
 * The timeline, grouped by year. Filtering happens in the browser, so the page
 * itself stays fully cached.
 */
export function JourneyTimeline({ entries }: { entries: JourneyEntry[] }) {
  const [group, setGroup] = useState<JourneyGroup | 'all'>('all');
  const visible = group === 'all' ? entries : entries.filter((entry) => entry.group === group);

  const years = new Map<string, JourneyEntry[]>();
  for (const entry of visible) {
    const year = entry.date.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), entry]);
  }

  const counts = (value: JourneyGroup) => entries.filter((entry) => entry.group === value).length;

  return (
    <div>
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {[{ value: 'all' as const, label: 'All' }, ...JOURNEY_GROUPS].map((option) => {
          const active = group === option.value;
          const count = option.value === 'all' ? entries.length : counts(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setGroup(option.value)}
              className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                active
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border text-muted hover:text-foreground'
              }`}
            >
              {option.label} <span className="font-mono text-xs opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-muted">Nothing here yet.</p>
      ) : (
        <div className="mt-10 space-y-12">
          {[...years].map(([year, items]) => (
            <section
              key={year}
              aria-labelledby={`year-${year}`}
              className="grid gap-4 sm:grid-cols-[5rem_1fr]"
            >
              <h2
                id={`year-${year}`}
                className="font-mono text-sm font-semibold text-muted sm:sticky sm:top-6 sm:self-start"
              >
                {year}
              </h2>
              <ol className="space-y-6 border-l border-border pl-6">
                {items.map((entry) => (
                  <li key={entry.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute top-1.5 -left-[29px] size-2.5 rounded-full ring-4 ring-background ${DOT[entry.group]}`}
                    />
                    <p className="font-mono text-xs text-muted">
                      <time dateTime={entry.date}>{formatJourneyDate(entry)}</time>
                      <span aria-hidden="true"> · </span>
                      {entry.label}
                    </p>
                    <EntryTitle entry={entry} />
                    {entry.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{entry.description}</p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function EntryTitle({ entry }: { entry: JourneyEntry }) {
  const className = 'mt-0.5 block font-medium';
  if (!entry.href) return <p className={className}>{entry.title}</p>;
  if (entry.external) {
    return (
      <a
        href={entry.href}
        target="_blank"
        rel="noreferrer"
        className={`${className} hover:text-accent`}
      >
        {entry.title} <span aria-hidden="true">↗</span>
      </a>
    );
  }
  return (
    <Link href={entry.href} className={`${className} hover:text-accent`}>
      {entry.title}
    </Link>
  );
}
