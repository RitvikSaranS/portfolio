import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Renders long-form Markdown (case studies, articles, bio) with consistent typography. */
export function Markdown({ content }: { content: string }) {
  return (
    <div className="prose prose-zinc max-w-none dark:prose-invert prose-headings:tracking-tight prose-a:text-accent prose-pre:border prose-pre:border-border">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
