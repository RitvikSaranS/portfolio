import { Injectable } from '@nestjs/common';
import type { Milestone, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MilestonesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<Milestone[]> {
    return this.prisma.milestone.findMany({ orderBy: [{ date: 'desc' }, { id: 'desc' }] });
  }

  create(data: Prisma.MilestoneCreateInput): Promise<Milestone> {
    return this.prisma.milestone.create({ data });
  }

  /** Throws P2025 (404) when the id doesn't exist. */
  update(id: number, data: Prisma.MilestoneUpdateInput): Promise<Milestone> {
    return this.prisma.milestone.update({ where: { id }, data });
  }

  async delete(id: number): Promise<void> {
    await this.prisma.milestone.delete({ where: { id } });
  }
}
