import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { INTERNAL_SECRET_HEADER } from '@/lib/internal';

/**
 * Called by the API when a scheduled item goes live (spec 001, 6.6), so the site
 * shows it within the minute. Requires the shared INTERNAL_SECRET.
 */
export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get(INTERNAL_SECRET_HEADER))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { tags?: unknown } | null;
  const tags = Array.isArray(body?.tags)
    ? body.tags.filter((tag): tag is string => typeof tag === 'string' && tag.length <= 256)
    : [];
  // expire: 0, so the next visitor gets the new content rather than a stale page.
  for (const tag of tags.slice(0, 50)) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags.length });
}

function isAuthorized(given: string | null): boolean {
  const secret = process.env.INTERNAL_SECRET;
  if (!secret || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
