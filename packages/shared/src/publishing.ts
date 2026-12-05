import { z } from 'zod';

/** What is stored. "Scheduled" and "live" are derived from status + publishedAt. */
export const contentStatusSchema = z.enum(['DRAFT', 'PUBLISHED']);
export type ContentStatus = z.infer<typeof contentStatusSchema>;

/** What the admin shows. */
export const contentStateSchema = z.enum(['draft', 'scheduled', 'live']);
export type ContentState = z.infer<typeof contentStateSchema>;

/** The earliest a schedule may be set, so it can't go live before the save finishes. */
export const MIN_SCHEDULE_LEAD_MS = 2 * 60 * 1000;

export function deriveState(
  status: ContentStatus,
  publishedAt: Date | string | null,
  now: Date = new Date(),
): ContentState {
  if (status === 'DRAFT' || publishedAt === null) return 'draft';
  return new Date(publishedAt).getTime() > now.getTime() ? 'scheduled' : 'live';
}

/**
 * Editor actions that change visibility:
 * - draft: save as draft, cancel a schedule, or unpublish
 * - publish: go live now
 * - schedule: go live at a future time (UTC; the browser converts from local time)
 */
export const publishActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('draft') }),
  z.object({ action: z.literal('publish') }),
  z.object({ action: z.literal('schedule'), publishAt: z.coerce.date() }),
]);
export type PublishAction = z.infer<typeof publishActionSchema>;

export interface PublishingFields {
  status: ContentStatus;
  publishedAt: Date | null;
}

export class PublishRuleError extends Error {}

/**
 * Applies an editor action to the stored fields. Pure, so it is easy to test.
 * Publishing a live item keeps its original date; edits never change it.
 */
export function applyPublishAction(
  current: PublishingFields,
  action: PublishAction,
  now: Date = new Date(),
): PublishingFields {
  switch (action.action) {
    case 'draft':
      return { status: 'DRAFT', publishedAt: current.publishedAt };
    case 'publish':
      if (deriveState(current.status, current.publishedAt, now) === 'live') return current;
      return { status: 'PUBLISHED', publishedAt: now };
    case 'schedule':
      if (deriveState(current.status, current.publishedAt, now) === 'live') {
        throw new PublishRuleError('This item is already live. Unpublish it before scheduling.');
      }
      if (action.publishAt.getTime() < now.getTime() + MIN_SCHEDULE_LEAD_MS) {
        throw new PublishRuleError('Pick a time at least 2 minutes from now.');
      }
      return { status: 'PUBLISHED', publishedAt: action.publishAt };
  }
}

/** The admin list filter: ?state=draft|scheduled|live. */
export const adminListQueryStateSchema = contentStateSchema.optional();
