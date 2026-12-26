import type { Code, Root } from 'mdast';
import { visit } from 'unist-util-visit';

/**
 * A ```mermaid code block becomes <figure data-mermaid="…"> instead of a code block,
 * so it skips syntax highlighting. The public renderer turns it into an SVG on the
 * server (rehype-mermaid); the editor preview renders it in the browser.
 */
export function remarkMermaid() {
  return (tree: Root) => {
    visit(tree, 'code', (node: Code, index, parent) => {
      if (node.lang !== 'mermaid' || index === undefined || !parent) return;
      parent.children[index] = {
        type: 'mermaid',
        value: node.value,
        data: {
          hName: 'figure',
          hProperties: { dataMermaid: node.value, className: ['diagram'] },
          hChildren: [],
        },
      } as unknown as Code;
    });
  };
}
