import { Injectable } from '@nestjs/common';
import type { SubscriberStatus } from '@portfolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma, Subscriber } from '../generated/prisma/client.js';

@Injectable()
export class SubscribersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<Subscriber | null> {
    return this.prisma.subscriber.findUnique({ where: { email } });
  }

  findById(id: number): Promise<Subscriber | null> {
    return this.prisma.subscriber.findUnique({ where: { id } });
  }

  create(data: Prisma.SubscriberCreateInput): Promise<Subscriber> {
    return this.prisma.subscriber.create({ data });
  }

  update(id: number, data: Prisma.SubscriberUpdateInput): Promise<Subscriber> {
    return this.prisma.subscriber.update({ where: { id }, data });
  }

  /**
   * Marks a pending subscriber active if the token matches and hasn't expired.
   * The conditional update makes the token single-use even under concurrent clicks.
   */
  async confirm(tokenHash: string, now: Date): Promise<Subscriber | null> {
    const subscriber = await this.prisma.subscriber.findUnique({
      where: { confirmTokenHash: tokenHash },
    });
    if (!subscriber || subscriber.status !== 'PENDING' || !subscriber.confirmExpiresAt) return null;
    if (subscriber.confirmExpiresAt <= now) return null;
    const { count } = await this.prisma.subscriber.updateMany({
      where: { id: subscriber.id, confirmTokenHash: tokenHash },
      data: { status: 'ACTIVE', confirmedAt: now, confirmTokenHash: null, confirmExpiresAt: null },
    });
    return count === 1 ? { ...subscriber, status: 'ACTIVE', confirmedAt: now } : null;
  }

  findActive(): Promise<Pick<Subscriber, 'id' | 'email'>[]> {
    return this.prisma.subscriber.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, email: true },
      orderBy: { id: 'asc' },
    });
  }

  findPage(
    filter: { status?: SubscriberStatus; q?: string },
    page: { skip: number; take: number },
  ): Promise<[Subscriber[], number]> {
    const where: Prisma.SubscriberWhereInput = {
      status: filter.status,
      ...(filter.q ? { email: { contains: filter.q, mode: 'insensitive' } } : {}),
    };
    return this.prisma.$transaction([
      this.prisma.subscriber.findMany({ where, orderBy: { id: 'desc' }, ...page }),
      this.prisma.subscriber.count({ where }),
    ]);
  }

  findAll(): Promise<Subscriber[]> {
    return this.prisma.subscriber.findMany({ orderBy: { id: 'asc' } });
  }

  async countByStatus(): Promise<Record<SubscriberStatus, number>> {
    const groups = await this.prisma.subscriber.groupBy({ by: ['status'], _count: { _all: true } });
    const counts: Record<SubscriberStatus, number> = { PENDING: 0, ACTIVE: 0, UNSUBSCRIBED: 0 };
    for (const group of groups) counts[group.status] = group._count._all;
    return counts;
  }

  async delete(id: number): Promise<void> {
    await this.prisma.subscriber.delete({ where: { id } });
  }

  async deleteStalePending(before: Date): Promise<number> {
    const { count } = await this.prisma.subscriber.deleteMany({
      where: { status: 'PENDING', createdAt: { lt: before } },
    });
    return count;
  }
}
