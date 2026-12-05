import type { Unsubscribe } from './templates/layout.js';

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribe?: Unsubscribe;
}

/**
 * Sends one email; returns the provider's message id. One implementation per
 * provider (spec 001, 7.5): SMTP (Mailpit) in development, Amazon SES in production.
 */
export abstract class EmailSender {
  abstract send(email: OutgoingEmail): Promise<string | null>;
}
