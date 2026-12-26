'use client';

import { useEffect, useState } from 'react';
import { DiagramError } from '@/components/markdown/diagram';

let nextId = 0;

/** Editor preview: draws the diagram in the browser (the site renders it on the server). */
export function DiagramPreview({ code }: { code: string }) {
  const [result, setResult] = useState<{ svg?: string; error?: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const { createMermaid } = await import('mermaid');
      const mermaid = createMermaid();
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      mermaid.initialize({ theme: prefersDark ? 'dark' : 'neutral' });
      try {
        const { svg } = await mermaid.render(`preview-${++nextId}`, code);
        if (!cancelled) setResult({ svg });
      } catch (error) {
        if (!cancelled)
          setResult({ error: error instanceof Error ? error.message : String(error) });
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code]);

  if (result?.error) return <DiagramError code={code} error={result.error} />;
  if (!result?.svg) return <p className="text-sm text-muted">Drawing diagram…</p>;
  return (
    <figure className="diagram not-prose" role="img" aria-label="Diagram">
      <div dangerouslySetInnerHTML={{ __html: result.svg }} />
    </figure>
  );
}
