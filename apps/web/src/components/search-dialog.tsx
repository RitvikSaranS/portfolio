'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { searchItems, type SearchItem } from '@/lib/search';

let indexPromise: Promise<SearchItem[]> | null = null;

/** Downloads the index once per visit, on first open. */
function loadIndex(): Promise<SearchItem[]> {
  indexPromise ??= fetch('/search-index.json')
    .then((response) => (response.ok ? (response.json() as Promise<SearchItem[]>) : []))
    .catch(() => {
      indexPromise = null;
      return [];
    });
  return indexPromise;
}

const noSubscribe = () => () => {};

/** A search button for the header; Ctrl/⌘+K or "/" opens it from anywhere. */
export function SearchDialog() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  // The shortcut label: ⌘K on Apple devices. The server renders "Ctrl K".
  const mac = useSyncExternalStore(
    noSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false,
  );

  const results = items ? searchItems(items, query) : [];

  function open() {
    setQuery('');
    setActive(0);
    dialog.current?.showModal();
    void loadIndex().then(setItems);
  }

  function go(item: SearchItem | undefined) {
    if (!item) return;
    dialog.current?.close();
    router.push(item.href);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '');
      if (
        (event.key === 'k' && (event.metaKey || event.ctrlKey)) ||
        (event.key === '/' && !typing)
      ) {
        event.preventDefault();
        if (!dialog.current?.open) open();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Search"
        className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-2 text-sm text-muted hover:border-accent hover:text-accent"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <kbd className="hidden font-mono text-[0.65rem] lg:inline">{mac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label="Search the site"
        onClick={(event) => event.target === dialog.current && dialog.current?.close()}
        className="m-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] rounded-xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center gap-2 border-b border-border px-4">
          <svg
            viewBox="0 0 24 24"
            className="size-4 shrink-0 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            autoFocus
            type="search"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `search-${active}` : undefined}
            placeholder="Search projects, posts and technologies…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActive((current) => Math.min(current + 1, results.length - 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActive((current) => Math.max(current - 1, 0));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                go(results[active]);
              }
            }}
            className="h-12 w-full bg-transparent text-base outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="font-mono text-[0.65rem] text-muted">Esc</kbd>
        </div>
        {query.trim() && (
          <ul id="search-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
            {items === null ? (
              <li className="px-3 py-6 text-center text-sm text-muted">Loading…</li>
            ) : results.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted">
                Nothing matches “{query}”.
              </li>
            ) : (
              results.map((item, index) => (
                <li
                  key={item.href}
                  id={`search-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(item)}
                  className={`cursor-pointer rounded-lg px-3 py-2 ${index === active ? 'bg-accent/10' : ''}`}
                >
                  <span className="font-mono text-[0.65rem] tracking-wider text-accent uppercase">
                    {item.kind}
                  </span>
                  <span className={`block font-medium ${index === active ? 'text-accent' : ''}`}>
                    {item.title}
                  </span>
                  {item.text && (
                    <span className="line-clamp-1 text-sm text-muted">{item.text}</span>
                  )}
                </li>
              ))
            )}
          </ul>
        )}
      </dialog>
    </>
  );
}
