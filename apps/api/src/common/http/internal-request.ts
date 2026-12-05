import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

/** Header carrying INTERNAL_SECRET on server-to-server calls between the website and the API. */
export const INTERNAL_SECRET_HEADER = 'x-internal-secret';

/**
 * True for the website's own server-side requests. They all come from one IP, so
 * per-IP rate limits would otherwise throttle every visitor at once under load.
 */
export function isInternalRequest(request: Request, secret: string): boolean {
  const given = request.header(INTERNAL_SECRET_HEADER);
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
