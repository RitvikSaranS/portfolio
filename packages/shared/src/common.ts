import { z } from 'zod';

/** URL-friendly identifier, e.g. "my-first-post". */
export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be lowercase words separated by dashes');

/** Numeric id from a route parameter, e.g. /admin/posts/:id. */
export const idSchema = z.coerce.number().int().positive();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Standard envelope for every list endpoint. */
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Optional free-text search, e.g. ?q=saas. Blank means "no search". */
export const searchQuerySchema = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((value) => value || undefined);

/** Comma-separated category slugs, e.g. ?tech=nestjs,kafka (items must match all). */
export const techFilterSchema = z
  .string()
  .optional()
  .transform((value) =>
    value
      ? [
          ...new Set(
            value
              .split(',')
              .map((slug) => slug.trim().toLowerCase())
              .filter(Boolean),
          ),
        ]
      : [],
  )
  .pipe(z.array(slugSchema).max(10));

/** An optional URL that may also be cleared with null (or an empty string from a form). */
export const optionalUrlSchema = z
  .union([z.url(), z.literal('').transform(() => null), z.null()])
  .optional();

/** An optional text that may also be cleared with null (or an empty string from a form). */
export function optionalTextSchema(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((value) => (value === '' ? null : value));
}

/**
 * Turns a title or name into a slug: "Hello, World!" -> "hello-world".
 * ".NET" becomes "dotnet" and "Next.js" becomes "nextjs", matching the data migration.
 */
export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/^\./, 'dot')
    .replace(/\.js$/, 'js')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/, '');
}
