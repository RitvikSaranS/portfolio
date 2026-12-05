'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';

/**
 * Search as you type: updates ?q= after a 300 ms pause, replacing the history
 * entry so the back button isn't flooded, without a full page reload.
 */
export function SearchBox({ label, placeholder }: { label: string; placeholder: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get('q') ?? '';
  const [value, setValue] = useState(current);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follow changes made elsewhere (e.g. "Clear filters"), keeping what is being typed.
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    if (value.trim() !== current) setValue(current);
  }

  function onChange(next: string) {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (next.trim()) params.set('q', next.trim());
      else params.delete('q');
      const query = params.toString().replaceAll('%2C', ',');
      startTransition(() => {
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    }, 300);
  }

  return (
    <form
      role="search"
      action={pathname}
      onSubmit={(event) => event.preventDefault()}
      className="relative"
    >
      <label htmlFor="search" className="sr-only">
        {label}
      </label>
      <input
        id="search"
        name="q"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm placeholder:text-muted focus:border-accent focus:outline-none"
      />
      {pending && (
        <span className="absolute top-1/2 right-3 size-3 -translate-y-1/2 animate-spin rounded-full border-2 border-border border-t-accent" />
      )}
    </form>
  );
}
