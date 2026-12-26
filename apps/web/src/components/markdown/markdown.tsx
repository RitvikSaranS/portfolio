import rehypeShiki from '@shikijs/rehype';
import { cacheLife } from 'next/cache';
import { MarkdownAsync } from 'react-markdown';
import type { ShikiTransformer } from 'shiki';
import type { Options } from 'react-markdown';
import { rehypePlugins, remarkPlugins } from '@/lib/markdown/plugins';
import { rehypeMermaid } from '@/lib/markdown/rehype-mermaid';
import { CodeBlock } from './code-block';
import { Diagram } from './diagram';
import { PROSE_CLASS, baseComponents } from './markdown-components';

/** Exposes the code block's language to the CodeBlock header. */
const languageLabel: ShikiTransformer = {
  pre(node) {
    node.properties['data-language'] = this.options.lang;
  },
};

/**
 * Highlighting runs here, on the server, at render time (the result is cached with
 * the page), so no highlighting JavaScript reaches the browser.
 */
const shiki: NonNullable<Options['rehypePlugins']>[number] = [
  rehypeShiki,
  {
    themes: { light: 'github-light', dark: 'github-dark' },
    defaultLanguage: 'text',
    fallbackLanguage: 'text',
    lazy: true,
    transformers: [languageLabel],
  },
];

/** Renders long-form Markdown (case studies, articles, bio) with the site's formatting standard. */
export async function Markdown({ content }: { content: string }) {
  // Cached by content, so each article is highlighted once rather than on every render.
  'use cache';
  cacheLife('max');
  return (
    <div className={PROSE_CLASS}>
      <MarkdownAsync
        remarkPlugins={remarkPlugins}
        rehypePlugins={[...rehypePlugins, rehypeMermaid, shiki]}
        components={{
          ...baseComponents,
          pre({ node, ...props }) {
            return <CodeBlock {...props} />;
          },
          figure({ node, ...props }) {
            const data = props as Record<string, unknown>;
            if (typeof data['data-mermaid'] === 'string') {
              return (
                <Diagram
                  code={data['data-mermaid']}
                  light={data['data-svg-light'] as string | undefined}
                  dark={data['data-svg-dark'] as string | undefined}
                  error={data['data-error'] as string | undefined}
                />
              );
            }
            return <figure {...props} />;
          },
        }}
      >
        {content}
      </MarkdownAsync>
    </div>
  );
}
