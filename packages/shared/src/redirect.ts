import { z } from 'zod';

export const redirectEntitySchema = z.enum(['project', 'post']);
export type RedirectEntity = z.infer<typeof redirectEntitySchema>;

/** Where an old slug now lives. */
export interface SlugRedirectTarget {
  slug: string;
}
