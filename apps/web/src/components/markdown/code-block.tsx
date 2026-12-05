'use client';

import { useRef, type ComponentProps } from 'react';
import { CopyButton } from '../copy-button';

type CodeBlockProps = ComponentProps<'pre'> & { 'data-language'?: string };

/** A highlighted code block with its language and a Copy button. */
export function CodeBlock({ children, 'data-language': language, ...props }: CodeBlockProps) {
  const ref = useRef<HTMLPreElement>(null);
  const label = language && language !== 'text' ? language : null;

  return (
    <div className="code-block not-prose">
      <div className="code-block-bar">
        <span>{label}</span>
        <CopyButton value={() => ref.current?.innerText ?? ''} />
      </div>
      <pre ref={ref} {...props}>
        {children}
      </pre>
    </div>
  );
}
