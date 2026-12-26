import { z } from 'zod';

/**
 * A page view, sent by the website's beacon. Only the path and the referring
 * site's host name are kept: no cookies, no IP address, no user agent.
 */
export const recordViewSchema = z.object({
  /** A public page path, e.g. "/blog/how-this-site-is-built". */
  path: z
    .string()
    .max(200)
    .regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/),
  /** document.referrer on the first page of a visit; empty for in-site navigation. */
  referrer: z.string().max(500).optional().default(''),
});
export type RecordViewInput = z.infer<typeof recordViewSchema>;

export const viewStatsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});
export type ViewStatsQuery = z.infer<typeof viewStatsQuerySchema>;

export interface ViewStats {
  days: number;
  total: number;
  /** One entry per day, oldest first, including days with no views. */
  daily: { day: string; views: number }[];
  pages: { path: string; views: number }[];
  referrers: { host: string; views: number }[];
}
