import { z } from 'zod';
import { paginationQuerySchema, searchQuerySchema } from './common.js';

export const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  /** Honeypot: hidden from people, filled in by bots. */
  website: z.string().max(500).optional(),
});
export type SubscribeInput = z.infer<typeof subscribeSchema>;

/** A confirm or unsubscribe token from an email link. */
export const newsletterTokenSchema = z.object({ token: z.string().min(10).max(300) });
export type NewsletterTokenInput = z.infer<typeof newsletterTokenSchema>;

export const subscriberStatusSchema = z.enum(['PENDING', 'ACTIVE', 'UNSUBSCRIBED']);
export type SubscriberStatus = z.infer<typeof subscriberStatusSchema>;

export const emailStatusSchema = z.enum(['QUEUED', 'SENT', 'FAILED']);
export type EmailStatus = z.infer<typeof emailStatusSchema>;

export const listSubscribersQuerySchema = paginationQuerySchema.extend({
  status: subscriberStatusSchema.optional(),
  q: searchQuerySchema,
});
export type ListSubscribersQuery = z.infer<typeof listSubscribersQuerySchema>;

export const listEmailsQuerySchema = paginationQuerySchema.extend({
  status: emailStatusSchema.optional(),
});
export type ListEmailsQuery = z.infer<typeof listEmailsQuerySchema>;

export interface AdminSubscriber {
  id: number;
  email: string;
  status: SubscriberStatus;
  consentAt: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
}

export interface SubscriberCounts {
  pending: number;
  active: number;
  unsubscribed: number;
}

export interface AdminEmail {
  id: number;
  to: string;
  template: string;
  status: EmailStatus;
  attempts: number;
  lastError: string | null;
  nextAttemptAt: string;
  sentAt: string | null;
  createdAt: string;
}

export interface TestEmailResult {
  to: string;
}
