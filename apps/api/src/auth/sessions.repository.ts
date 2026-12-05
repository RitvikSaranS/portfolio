import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma, Session, User } from '../generated/prisma/client.js';

@Injectable()
export class SessionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.SessionUncheckedCreateInput): Promise<Session> {
    return this.prisma.session.create({ data });
  }

  findWithUser(id: string): Promise<(Session & { user: User }) | null> {
    return this.prisma.session.findUnique({ where: { id }, include: { user: true } });
  }

  findByUser(userId: number, now: Date): Promise<Session[]> {
    return this.prisma.session.findMany({
      where: { userId, expiresAt: { gt: now } },
      orderBy: { lastSeenAt: 'desc' },
    });
  }

  async touch(id: string, lastSeenAt: Date): Promise<void> {
    await this.prisma.session.update({ where: { id }, data: { lastSeenAt } });
  }

  async delete(id: string, userId?: number): Promise<number> {
    return (await this.prisma.session.deleteMany({ where: { id, userId } })).count;
  }

  async deleteForUser(userId: number, exceptId?: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { userId, ...(exceptId ? { id: { not: exceptId } } : {}) },
    });
  }

  async deleteExpired(idleBefore: Date, now: Date): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { OR: [{ expiresAt: { lte: now } }, { lastSeenAt: { lte: idleBefore } }] },
    });
  }
}
