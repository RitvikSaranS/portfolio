import type { Components } from 'react-markdown';
import { siteConfig } from '@/lib/site';

function isExternal(href: string | undefined): boolean {
  return Boolean(href && /^https?:\/\//.test(href) && !href.startsWith(siteConfig.url));
}

/** Typography for rendered Markdown, shared by the public pages and the editor preview. */
export const PROSE_CLASS =
  'prose prose-zinc max-w-none dark:prose-invert prose-headings:scroll-mt-20 prose-headings:tracking-tight prose-a:text-accent';

/** Element overrides shared by the public renderer and the editor preview. */
export const baseComponents: Components = {
  a({ node, href, children, ...props }) {
    if (!isExternal(href)) {
      return (
        <a href={href} {...props}>
          {children}
        </a>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
        <span aria-hidden="true" className="external-mark">
          ↗
        </span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  },
  img({ node, src, alt, ...props }) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Markdown images have no known size up front
      <img
        src={typeof src === 'string' ? src : undefined}
        alt={alt ?? ''}
        loading="lazy"
        decoding="async"
        {...props}
      />
    );
  },
  table({ node, ...props }) {
    return (
      <div className="table-scroll">
        <table {...props} />
      </div>
    );
  },
};
