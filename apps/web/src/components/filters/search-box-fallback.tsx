/** Static placeholder shown while the search box hydrates. */
export function SearchBoxFallback({ placeholder }: { placeholder: string }) {
  return (
    <div className="w-full rounded-lg border border-border px-3 py-2 text-sm text-muted">
      {placeholder}
    </div>
  );
}
