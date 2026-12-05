import 'server-only';

/** Header carrying INTERNAL_SECRET between this site's server and the API (both directions). */
export const INTERNAL_SECRET_HEADER = 'x-internal-secret';

/**
 * Sent on every server-side API request. The API exempts these from per-IP rate
 * limits: they all come from this server, whatever the number of visitors.
 */
export function internalHeaders(): Record<string, string> {
  const secret = process.env.INTERNAL_SECRET;
  return secret ? { [INTERNAL_SECRET_HEADER]: secret } : {};
}
