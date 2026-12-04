import type { ReactNode } from 'react';

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-sm font-medium underline decoration-border underline-offset-4 hover:text-accent hover:decoration-accent"
    >
      {children} ↗
    </a>
  );
}
