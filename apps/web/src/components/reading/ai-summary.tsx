'use client';

import type { AiSummary as AiSummaryDto } from '@portfolio/shared';
import type { Element, ElementContent, Root, Text } from 'hast';
import { useId, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Status = 'idle' | 'thinking' | 'done' | 'error';

const MIN_THINKING_MS = 700;
const REVEAL_MS = 1200;

/** Wraps every word in a span with its position, so CSS can fade words in one after another. */
function rehypeWords() {
  return (tree: Root) => {
    let index = 0;
    const split = (text: Text): ElementContent[] =>
      text.value.split(/(\s+)/).map((part) =>
        part.trim()
          ? {
              type: 'element',
              tagName: 'span',
              properties: { className: ['ai-word'], style: `--i:${index++}` },
              children: [{ type: 'text', value: part }],
            }
          : { type: 'text', value: part },
      );
    const walk = (node: Element) => {
      node.children = node.children.flatMap((child) => {
        if (child.type === 'text') return split(child);
        if (child.type === 'element') walk(child);
        return [child];
      });
    };
    for (const child of tree.children) if (child.type === 'element') walk(child);
  };
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * "✨ AI summary": a saved, reviewed summary (not generated live). It is fetched
 * only on click, shown after a short "thinking" state, then revealed word by word.
 */
export function AiSummary({ entity, slug }: { entity: 'projects' | 'posts'; slug: string }) {
  const panelId = useId();
  const [status, setStatus] = useState<Status>('idle');
  const [summary, setSummary] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function load() {
    setOpen(true);
    if (summary) return;
    setStatus('thinking');
    const reduced = prefersReducedMotion();
    try {
      const [response] = await Promise.all([
        fetch(`/api/${entity}/${encodeURIComponent(slug)}/ai-summary`),
        reduced ? null : new Promise((resolve) => setTimeout(resolve, MIN_THINKING_MS)),
      ]);
      if (!response.ok) throw new Error(String(response.status));
      setSummary(((await response.json()) as AiSummaryDto).summary);
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }

  const words = summary ? summary.split(/\s+/).length : 1;
  const step = Math.min(40, REVEAL_MS / words);

  return (
    <div className="my-8">
      <button
        type="button"
        onClick={open ? () => setOpen(false) : load}
        aria-expanded={open}
        aria-controls={panelId}
        className="ai-pill inline-flex items-center gap-2 rounded-full border border-accent/40 px-4 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-accent/10"
      >
        <span aria-hidden="true">✨</span>
        AI summary
        {open && status === 'done' && <span aria-hidden="true">▴</span>}
      </button>

      <div id={panelId} aria-live="polite" hidden={!open} className="mt-4">
        {status === 'thinking' && (
          <div className="ai-panel">
            <p className="flex items-center gap-2 text-sm text-muted">
              <span className="ai-sparkle" aria-hidden="true">
                ✨
              </span>
              Generating summary…
            </p>
            <div className="mt-4 space-y-2.5" aria-hidden="true">
              <div className="ai-skeleton w-full" />
              <div className="ai-skeleton w-11/12" />
              <div className="ai-skeleton w-4/5" />
              <div className="ai-skeleton w-2/3" />
            </div>
          </div>
        )}
        {status === 'done' && summary && (
          <div className="ai-panel">
            <div
              className="ai-reveal prose prose-sm prose-zinc max-w-none dark:prose-invert"
              style={{ ['--ai-step' as string]: `${step}ms` }}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeWords]}>
                {summary}
              </ReactMarkdown>
            </div>
            <p className="mt-4 text-xs text-muted">AI summary · may not capture every detail</p>
          </div>
        )}
        {status === 'error' && (
          <p className="text-sm text-muted">
            Couldn&apos;t load the summary ·{' '}
            <button
              type="button"
              onClick={load}
              className="font-medium text-accent hover:underline"
            >
              Try again
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
