import type { ContentState } from '@portfolio/shared';

/**
 * The single definition of "public": PUBLISHED and its go-live time has arrived.
 * Every public query for projects and posts goes through this helper, so drafts
 * and scheduled items can't leak through a forgotten condition.
 */
export function liveWhere(now: Date) {
  return { status: 'PUBLISHED' as const, publishedAt: { lte: now } };
}

/** Where-clause for an admin state filter (draft / scheduled / live). */
export function stateWhere(state: ContentState, now: Date) {
  switch (state) {
    case 'draft':
      return { OR: [{ status: 'DRAFT' as const }, { publishedAt: null }] };
    case 'scheduled':
      return { status: 'PUBLISHED' as const, publishedAt: { gt: now } };
    case 'live':
      return liveWhere(now);
  }
}
