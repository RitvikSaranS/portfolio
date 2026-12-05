import type { Element, ElementContent, Root } from 'hast';
import { visit } from 'unist-util-visit';

/**
 * A standalone image (already unwrapped from its paragraph) becomes a <figure>,
 * with the Markdown title as its caption: ![alt](src "Caption").
 */
export function rehypeFigures() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element, index, parent) => {
      if (node.tagName !== 'img' || index === undefined || !parent) return;
      if (parent.type === 'element' && ['p', 'a', 'figure'].includes(parent.tagName)) return;

      const title = node.properties.title;
      delete node.properties.title;
      const children: ElementContent[] = [node];
      if (typeof title === 'string' && title) {
        children.push({
          type: 'element',
          tagName: 'figcaption',
          properties: {},
          children: [{ type: 'text', value: title }],
        });
      }
      parent.children[index] = { type: 'element', tagName: 'figure', properties: {}, children };
    });
  };
}
