import 'server-only';
import type { Element, Root } from 'hast';
import { createMermaid } from 'mermaid';
import { visit } from 'unist-util-visit';

/** One instance per theme, so concurrent renders never share a theme setting. */
const light = createMermaid();
light.initialize({ theme: 'neutral' });
const dark = createMermaid();
dark.initialize({ theme: 'dark' });

let counter = 0;

/**
 * Renders each diagram (from remark-mermaid) to SVG on the server, once per theme:
 * the page is cached, so visitors get static SVG and no diagram JavaScript.
 * A diagram that fails to parse keeps its code and gets the error message instead.
 */
export function rehypeMermaid() {
  return async (tree: Root) => {
    const figures: Element[] = [];
    visit(tree, 'element', (node: Element) => {
      if (node.tagName === 'figure' && typeof node.properties.dataMermaid === 'string') {
        figures.push(node);
      }
    });
    for (const figure of figures) {
      const code = figure.properties.dataMermaid as string;
      const id = `diagram-${++counter}`;
      try {
        const [lightSvg, darkSvg] = await Promise.all([
          light.render(`${id}-l`, code),
          dark.render(`${id}-d`, code),
        ]);
        figure.properties.dataSvgLight = lightSvg.svg;
        figure.properties.dataSvgDark = darkSvg.svg;
      } catch (error) {
        figure.properties.dataError = error instanceof Error ? error.message : String(error);
      }
    }
  };
}
