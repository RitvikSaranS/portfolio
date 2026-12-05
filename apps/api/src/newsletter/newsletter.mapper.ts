import type { AdminSubscriber } from '@portfolio/shared';
import type { Subscriber } from '../generated/prisma/client.js';

export function toAdminSubscriber(subscriber: Subscriber): AdminSubscriber {
  return {
    id: subscriber.id,
    email: subscriber.email,
    status: subscriber.status,
    consentAt: subscriber.consentAt.toISOString(),
    confirmedAt: subscriber.confirmedAt?.toISOString() ?? null,
    unsubscribedAt: subscriber.unsubscribedAt?.toISOString() ?? null,
  };
}
