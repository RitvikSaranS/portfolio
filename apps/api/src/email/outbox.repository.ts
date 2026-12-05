import { Injectable } from '@nestjs/common';
import type { EmailStatus } from '@portfolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { EmailOutbox, Prisma } from '../generated/prisma/client.js';

@Injectable()
export class OutboxRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Adds emails; any whose dedupeKey already exists is skipped (never sent twice). */
  async add(entries: Prisma.EmailOutboxCreateManyInput[]): Promise<number> {
    if (entries.length === 0) return 0;
    const { count } = await this.prisma.emailOutbox.createMany({
      data: entries,
      skipDuplicates: true,
    });
    return count;
  }

  findDue(now: Date, take: number): Promise<EmailOutbox[]> {
    return this.prisma.emailOutbox.findMany({
      where: { status: 'QUEUED', nextAttemptAt: { lte: now } },
      orderBy: { nextAttemptAt: 'asc' },
      take,
    });
  }

  async markSent(id: number, providerId: string | null, now: Date): Promise<void> {
    await this.prisma.emailOutbox.update({
      where: { id },
      data: {
        status: 'SENT',
        sentAt: now,
        providerId,
        attempts: { increment: 1 },
        lastError: null,
      },
    });
  }

  async markFailedAttempt(id: number, error: string, retryAt: Date | null): Promise<void> {
    await this.prisma.emailOutbox.update({
      where: { id },
      data: {
        attempts: { increment: 1 },
        lastError: error.slice(0, 1000),
        ...(retryAt ? { nextAttemptAt: retryAt } : { status: 'FAILED' }),
      },
    });
  }

  findPage(
    status: EmailStatus | undefined,
    page: { skip: number; take: number },
  ): Promise<[EmailOutbox[], number]> {
    const where = status ? { status } : {};
    return this.prisma.$transaction([
      this.prisma.emailOutbox.findMany({ where, orderBy: { id: 'desc' }, ...page }),
      this.prisma.emailOutbox.count({ where }),
    ]);
  }
}
