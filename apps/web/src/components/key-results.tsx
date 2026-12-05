/** A project's key results, shown first for recruiters. */
export function KeyResults({ highlights }: { highlights: string[] }) {
  if (highlights.length === 0) return null;
  return (
    <section aria-labelledby="key-results" className="rounded-xl border border-border p-5">
      <h2 id="key-results" className="text-xs font-semibold tracking-wider text-accent uppercase">
        Key results
      </h2>
      <ul className="mt-3 space-y-2">
        {highlights.map((highlight) => (
          <li key={highlight} className="flex gap-3">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
            <span>{highlight}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
