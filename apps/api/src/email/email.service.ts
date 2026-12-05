import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Interval } from '@nestjs/schedule';
import type { AdminEmail, ListEmailsQuery, Paginated } from '@portfolio/shared';
import type { Env } from '../config/env.js';
import type { Prisma } from '../generated/prisma/client.js';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import { nextAttemptAt } from './backoff.js';
import { EmailSender } from './email.sender.js';
import { OutboxRepository } from './outbox.repository.js';
import {
  isEmailTemplate,
  renderEmail,
  type EmailPayloads,
  type EmailTemplate,
} from './templates/index.js';

const BATCH_SIZE = 20;

export interface QueuedEmail<T extends EmailTemplate = EmailTemplate> {
  /** Unique per logical email, e.g. "announce:post:12:sub:5": queuing it again is a no-op. */
  dedupeKey: string;
  to: string;
  template: T;
  payload: EmailPayloads[T];
  subscriberId?: number;
}

/**
 * The outbox (spec 001, 7.5). Callers queue emails; a job sends due ones every
 * 10 seconds and retries failures with backoff. A crash between queue and send
 * loses nothing, and the dedupe key means nothing is delivered twice.
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly jobsEnabled: boolean;
  private running: Promise<number> | null = null;

  constructor(
    private readonly outbox: OutboxRepository,
    private readonly sender: EmailSender,
    config: ConfigService<Env, true>,
  ) {
    this.jobsEnabled = config.get('JOBS_ENABLED', { infer: true });
  }

  async queue(emails: QueuedEmail[]): Promise<number> {
    const added = await this.outbox.add(
      emails.map((email) => ({
        dedupeKey: email.dedupeKey,
        to: email.to,
        template: email.template,
        payload: email.payload as unknown as Prisma.InputJsonValue,
        subscriberId: email.subscriberId,
      })),
    );
    // Send soon rather than at the next tick (sign-up confirmations feel instant).
    if (added > 0 && this.jobsEnabled) void this.sendDue().catch(() => undefined);
    return added;
  }

  @Interval(10_000)
  async tick(): Promise<void> {
    if (this.jobsEnabled) await this.sendDue();
  }

  /** Sends what's due, in batches. Overlapping calls share one run. Returns how many were sent. */
  sendDue(now = new Date()): Promise<number> {
    this.running ??= this.run(now).finally(() => (this.running = null));
    return this.running;
  }

  private async run(now: Date): Promise<number> {
    let sent = 0;
    for (;;) {
      const due = await this.outbox.findDue(now, BATCH_SIZE);
      for (const email of due) {
        try {
          if (!isEmailTemplate(email.template))
            throw new Error(`Unknown template ${email.template}`);
          const rendered = await renderEmail(email.template, email.payload as never);
          const providerId = await this.sender.send({ to: email.to, ...rendered });
          await this.outbox.markSent(email.id, providerId, new Date());
          sent++;
        } catch (error) {
          const retryAt = nextAttemptAt(email.attempts + 1, new Date());
          const message = (error as Error).message;
          this.logger.warn(
            `Email ${email.id} (${email.template}) failed: ${message}${retryAt ? '' : ' (giving up)'}`,
          );
          await this.outbox.markFailedAttempt(email.id, message, retryAt);
        }
      }
      if (due.length < BATCH_SIZE) return sent;
    }
  }

  async list(query: ListEmailsQuery): Promise<Paginated<AdminEmail>> {
    const [items, total] = await this.outbox.findPage(query.status, toSkipTake(query));
    return paginate(
      items.map((email) => ({
        id: email.id,
        to: email.to,
        template: email.template,
        status: email.status,
        attempts: email.attempts,
        lastError: email.lastError,
        nextAttemptAt: email.nextAttemptAt.toISOString(),
        sentAt: email.sentAt?.toISOString() ?? null,
        createdAt: email.createdAt.toISOString(),
      })),
      total,
      query,
    );
  }
}
