import { slugify } from '@portfolio/shared';

describe('slugify', () => {
  it.each([
    ['Hello, World!', 'hello-world'],
    ['  Multi-tenant   SaaS  ', 'multi-tenant-saas'],
    ['.NET', 'dotnet'],
    ['Next.js', 'nextjs'],
    ['Crème brûlée', 'creme-brulee'],
    ['!!!', ''],
  ])('%j -> %j', (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });
});
