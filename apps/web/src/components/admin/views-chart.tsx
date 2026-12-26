'use client';

import { useState } from 'react';
import type { ViewStats } from '@portfolio/shared';

function formatDay(day: string, withYear = false): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: withYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}

/** Daily views as thin bars; hover or focus a day for its count. A table follows for screen readers. */
export function ViewsChart({ daily }: { daily: ViewStats['daily'] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((row) => row.views));
  const shown = active === null ? null : daily[active];

  return (
    <figure className="rounded-lg border border-border p-4">
      <div className="mb-2 h-5 text-sm" aria-live="polite">
        {shown ? (
          <>
            <span className="font-medium">{shown.views.toLocaleString()}</span>{' '}
            <span className="text-muted">
              {shown.views === 1 ? 'view' : 'views'} on {formatDay(shown.day, true)}
            </span>
          </>
        ) : (
          <span className="text-muted">Hover a day for its count</span>
        )}
      </div>
      <div
        className="flex h-40 items-end gap-[2px] border-b border-border"
        onMouseLeave={() => setActive(null)}
        aria-hidden="true"
      >
        {daily.map((row, index) => (
          <div
            key={row.day}
            onMouseEnter={() => setActive(index)}
            className="flex h-full min-w-0 flex-1 items-end"
          >
            <div
              className={`mx-auto w-full max-w-6 rounded-t-[4px] ${active === index ? 'bg-accent' : 'bg-accent/70'}`}
              style={{ height: row.views === 0 ? 0 : `max(2px, ${(row.views / max) * 100}%)` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[0.65rem] text-muted">
        <span>{daily[0] && formatDay(daily[0].day)}</span>
        <span>Peak {max.toLocaleString()}</span>
        <span>{daily.at(-1) && formatDay(daily.at(-1)!.day)}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs text-muted">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 text-right font-medium">Views</th>
            </tr>
          </thead>
          <tbody>
            {daily.map((row) => (
              <tr key={row.day} className="border-t border-border">
                <td className="py-1">{formatDay(row.day, true)}</td>
                <td className="py-1 text-right tabular-nums">{row.views.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
