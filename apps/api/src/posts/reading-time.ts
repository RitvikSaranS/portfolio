const WORDS_PER_MINUTE = 220;

/** Estimated minutes to read a Markdown body. Always at least 1. */
export function readingMinutes(markdown: string): number {
  const words = markdown
    .replace(/```[\s\S]*?```/g, ' ') // code blocks are skimmed, not read word by word
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
