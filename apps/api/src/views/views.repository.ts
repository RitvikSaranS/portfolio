import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ViewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Adds one view to the path (and the referring host, if any) for the day, in one transaction. */
  async record(path: string, host: string | null, day: Date): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.pageView.upsert({
        where: { path_day: { path, day } },
        create: { path, day, views: 1 },
        update: { views: { increment: 1 } },
      }),
      ...(host
        ? [
            this.prisma.referrerView.upsert({
              where: { host_day: { host, day } },
              create: { host, day, views: 1 },
              update: { views: { increment: 1 } },
            }),
          ]
        : []),
    ]);
  }

  async daily(since: Date): Promise<{ day: Date; views: number }[]> {
    const rows = await this.prisma.pageView.groupBy({
      by: ['day'],
      where: { day: { gte: since } },
      _sum: { views: true },
      orderBy: { day: 'asc' },
    });
    return rows.map((row) => ({ day: row.day, views: row._sum.views ?? 0 }));
  }

  async topPages(since: Date, take: number): Promise<{ path: string; views: number }[]> {
    const rows = await this.prisma.pageView.groupBy({
      by: ['path'],
      where: { day: { gte: since } },
      _sum: { views: true },
      orderBy: { _sum: { views: 'desc' } },
      take,
    });
    return rows.map((row) => ({ path: row.path, views: row._sum.views ?? 0 }));
  }

  async topReferrers(since: Date, take: number): Promise<{ host: string; views: number }[]> {
    const rows = await this.prisma.referrerView.groupBy({
      by: ['host'],
      where: { day: { gte: since } },
      _sum: { views: true },
      orderBy: { _sum: { views: 'desc' } },
      take,
    });
    return rows.map((row) => ({ host: row.host, views: row._sum.views ?? 0 }));
  }
}
