import { readingMinutes } from './reading-time.js';

describe('readingMinutes', () => {
  it('returns at least one minute for short or empty text', () => {
    expect(readingMinutes('')).toBe(1);
    expect(readingMinutes('hello world')).toBe(1);
  });

  it('scales with word count', () => {
    expect(readingMinutes('word '.repeat(1100))).toBe(5);
  });

  it('ignores fenced code blocks', () => {
    const code = '```ts\n' + 'const x = 1;\n'.repeat(500) + '```';
    expect(readingMinutes(code)).toBe(1);
  });
});
