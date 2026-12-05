'use client';

import { useRef, useState } from 'react';
import { parsePostMarkdown, type ImportedPost } from '@/lib/post-import';
import { Button } from './ui';

/**
 * Fills the editor from a Markdown file with front matter (docs/writing-guide.md),
 * e.g. a post an AI wrote. From a .md file, or pasted.
 */
export function MarkdownImport({
  hasContent,
  onImport,
}: {
  hasContent: boolean;
  /** Applies the post; returns a note for the author, if any. */
  onImport: (post: ImportedPost) => string | null;
}) {
  const [note, setNote] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState('');

  function apply(source: string) {
    if (!source.trim()) return;
    if (hasContent && !window.confirm('Replace the fields you have with the imported post?')) {
      return;
    }
    setNote(onImport(parsePostMarkdown(source)) ?? 'Imported. Check the fields, then save.');
    setPasting(false);
    setText('');
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border p-3">
      <span className="text-sm text-muted">Written elsewhere, or by AI?</span>
      <Button type="button" variant="secondary" onClick={() => fileInput.current?.click()}>
        Import .md
      </Button>
      <Button type="button" variant="secondary" onClick={() => setPasting((open) => !open)}>
        Paste Markdown
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept=".md,.markdown,text/markdown,text/plain"
        className="hidden"
        aria-label="Markdown file to import"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) apply(await file.text());
        }}
      />
      {pasting && (
        <div className="basis-full">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Markdown with front matter
            <textarea
              rows={10}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={
                '---\ntitle: ...\ntldr: ...\ntechnologies: [TypeScript, PostgreSQL]\n---\n\nThe article...'
              }
              className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs font-normal"
            />
          </label>
          <div className="mt-2 flex gap-2">
            <Button type="button" onClick={() => apply(text)} disabled={!text.trim()}>
              Import
            </Button>
            <Button type="button" variant="secondary" onClick={() => setPasting(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      {note && (
        <p role="status" className="basis-full text-xs text-muted">
          {note}
        </p>
      )}
    </div>
  );
}
