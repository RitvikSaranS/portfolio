import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeSlug from 'rehype-slug';
import rehypeUnwrapImages from 'rehype-unwrap-images';
import remarkGfm from 'remark-gfm';
import type { Options } from 'react-markdown';
import { rehypeFigures } from './rehype-figures';
import { remarkCallouts } from './remark-callouts';
import { remarkMermaid } from './remark-mermaid';

/**
 * The Markdown pipeline shared by the public renderer and the editor preview.
 * Raw HTML is never enabled (no rehype-raw), so content can't inject markup.
 */
export const remarkPlugins: NonNullable<Options['remarkPlugins']> = [
  remarkGfm,
  remarkCallouts,
  remarkMermaid,
];

export const rehypePlugins: NonNullable<Options['rehypePlugins']> = [
  rehypeSlug,
  [
    rehypeAutolinkHeadings,
    {
      behavior: 'append',
      properties: { className: ['heading-anchor'], ariaHidden: 'true', tabIndex: -1 },
      content: { type: 'text', value: '#' },
    },
  ],
  rehypeUnwrapImages,
  rehypeFigures,
];
