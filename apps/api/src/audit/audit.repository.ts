import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuditLog, Prisma } from '../generated/prisma/client.js';

@Injectable()
export class AuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.AuditLogUncheckedCreateInput): Promise<void> {
    await this.prisma.auditLog.create({ data });
  }

  findPage(page: { skip: number; take: number }): Promise<[AuditLog[], number]> {
    return this.prisma.$transaction([
      this.prisma.auditLog.findMany({ orderBy: { id: 'desc' }, ...page }),
      this.prisma.auditLog.count(),
    ]);
  }
}
