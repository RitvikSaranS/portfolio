'use client';

import { useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import Markdown from 'react-markdown';
import { PROSE_CLASS, baseComponents } from '@/components/markdown/markdown-components';
import { rehypePlugins, remarkPlugins } from '@/lib/markdown/plugins';
import { DiagramPreview } from './diagram-preview';
import { uploadFile } from '@/lib/admin/upload';
import { inputClass } from './ui';

type Edit = { before: string; after?: string; placeholder?: string; line?: boolean };

const TOOLS: { label: string; title: string; edit: Edit }[] = [
  {
    label: 'H2',
    title: 'Section heading',
    edit: { before: '## ', placeholder: 'Heading', line: true },
  },
  {
    label: 'H3',
    title: 'Sub-heading',
    edit: { before: '### ', placeholder: 'Heading', line: true },
  },
  { label: 'B', title: 'Bold', edit: { before: '**', after: '**', placeholder: 'bold' } },
  { label: 'I', title: 'Italic', edit: { before: '_', after: '_', placeholder: 'italic' } },
  {
    label: 'Link',
    title: 'Link',
    edit: { before: '[', after: '](https://)', placeholder: 'text' },
  },
  { label: '`x`', title: 'Inline code', edit: { before: '`', after: '`', placeholder: 'code' } },
  {
    label: '{ }',
    title: 'Code block',
    edit: { before: '```ts\n', after: '\n```', placeholder: 'code', line: true },
  },
  { label: '•', title: 'List', edit: { before: '- ', placeholder: 'item', line: true } },
  { label: '❝', title: 'Quote', edit: { before: '> ', placeholder: 'quote', line: true } },
  {
    label: 'Note',
    title: 'Callout (NOTE, TIP, IMPORTANT, WARNING or CAUTION)',
    edit: { before: '> [!NOTE]\n> ', placeholder: 'Something worth knowing', line: true },
  },
  {
    label: 'Diagram',
    title: 'Diagram (Mermaid: flowchart, sequenceDiagram, erDiagram…)',
    edit: {
      before: '```mermaid\nflowchart LR\n  ',
      after: '\n```',
      placeholder: 'Client --> API --> DB[(PostgreSQL)]',
      line: true,
    },
  },
];

/**
 * Markdown with a toolbar, a live preview, and images by paste, drop or button
 * (uploaded to S3, then inserted as ![alt](/media/...)).
 */
export function MarkdownEditor({
  label,
  value,
  onChange,
  rows = 22,
  template,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  /** A starting structure, offered as a toolbar button (e.g. the case study outline). */
  template?: { label: string; text: string };
}) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function apply(edit: Edit) {
    const element = textarea.current;
    if (!element) return;
    const { selectionStart: start, selectionEnd: end } = element;
    const selected = value.slice(start, end) || edit.placeholder || '';
    const atLineStart = start === 0 || value[start - 1] === '\n';
    const before = edit.line && !atLineStart ? `\n${edit.before}` : edit.before;
    const next = value.slice(0, start) + before + selected + (edit.after ?? '') + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function insertAtCursor(text: string) {
    const element = textarea.current;
    const position = element?.selectionStart ?? value.length;
    onChange(value.slice(0, position) + text + value.slice(position));
  }

  async function uploadImages(files: File[]) {
    const images = files.filter((file) => file.type.startsWith('image/'));
    if (images.length === 0) return;
    setError(null);
    for (const file of images) {
      setUploading((count) => count + 1);
      try {
        const alt = window.prompt('Describe the image (alt text, for screen readers):', '') ?? '';
        const media = await uploadFile(file, 'IMAGE', alt);
        insertAtCursor(`\n![${alt}](${media.path})\n`);
      } catch (uploadError) {
        setError((uploadError as Error).message);
      } finally {
        setUploading((count) => count - 1);
      }
    }
  }

  function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData.files);
    if (files.some((file) => file.type.startsWith('image/'))) {
      event.preventDefault();
      void uploadImages(files);
    }
  }

  function onDrop(event: DragEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.dataTransfer.files);
    if (files.length) {
      event.preventDefault();
      void uploadImages(files);
    }
  }

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">{label}</span>
        <div role="tablist" className="flex gap-1">
          {(['write', 'preview'] as const).map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={tab === name}
              onClick={() => setTab(name)}
              className={`rounded-md px-3 py-1 text-xs capitalize ${tab === name ? 'bg-accent/10 font-medium text-accent' : 'text-muted hover:text-foreground'}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      {tab === 'write' ? (
        <>
          <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1">
            {TOOLS.map((tool) => (
              <button
                key={tool.title}
                type="button"
                title={tool.title}
                aria-label={tool.title}
                onClick={() => apply(tool.edit)}
                className="rounded border border-border px-2 py-0.5 font-mono text-xs hover:border-accent hover:text-accent"
              >
                {tool.label}
              </button>
            ))}
            {template && (
              <button
                type="button"
                onClick={() => {
                  if (!value.trim()) onChange(template.text);
                  else if (window.confirm('Add the outline below what you have written?')) {
                    onChange(`${value.trimEnd()}\n\n${template.text}`);
                  }
                }}
                className="rounded border border-accent/40 px-2 py-0.5 text-xs text-accent hover:border-accent"
              >
                {template.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="rounded border border-border px-2 py-0.5 text-xs hover:border-accent hover:text-accent"
            >
              Image…
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/webp,image/jpeg,image/png,image/gif"
              multiple
              hidden
              onChange={(event) => {
                void uploadImages(Array.from(event.target.files ?? []));
                event.target.value = '';
              }}
            />
          </div>
          <textarea
            ref={textarea}
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onPaste={onPaste}
            onDrop={onDrop}
            rows={rows}
            spellCheck
            className={`${inputClass} font-mono text-[13px] leading-relaxed`}
          />
          <span className="text-xs text-muted">
            {uploading > 0
              ? `Uploading ${uploading} image${uploading > 1 ? 's' : ''}…`
              : 'Markdown. Paste or drop images to upload them. Code blocks are highlighted on the live site.'}
          </span>
          {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
        </>
      ) : (
        <div className={`${PROSE_CLASS} min-h-64 rounded-md border border-border p-5`}>
          {value.trim() ? (
            <Markdown
              remarkPlugins={remarkPlugins}
              rehypePlugins={rehypePlugins}
              components={{
                ...baseComponents,
                figure({ node, ...props }) {
                  const code = (props as Record<string, unknown>)['data-mermaid'];
                  if (typeof code === 'string') return <DiagramPreview code={code} />;
                  return <figure {...props} />;
                },
              }}
            >
              {value}
            </Markdown>
          ) : (
            <p className="text-muted">Nothing to preview yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
