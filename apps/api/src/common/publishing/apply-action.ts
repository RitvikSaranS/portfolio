import { BadRequestException } from '@nestjs/common';
import {
  applyPublishAction,
  PublishRuleError,
  type PublishAction,
  type PublishingFields,
} from '@portfolio/shared';

/** Applies an editor action, turning a broken rule into a 400 with a readable message. */
export function applyPublishActionOrThrow(
  current: PublishingFields,
  action: PublishAction,
  now: Date,
): PublishingFields {
  try {
    return applyPublishAction(current, action, now);
  } catch (error) {
    if (error instanceof PublishRuleError) throw new BadRequestException(error.message);
    throw error;
  }
}

/** Audit action names for each visibility change. */
export const VISIBILITY_AUDIT: Record<PublishAction['action'], string> = {
  draft: 'UNPUBLISH',
  publish: 'PUBLISH',
  schedule: 'SCHEDULE',
};
