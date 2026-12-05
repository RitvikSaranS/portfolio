import { Injectable } from '@nestjs/common';
import type { MediaKind } from '@portfolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Media, Prisma } from '../generated/prisma/client.js';

export type MediaWithUses = Media & { _count: { projectCovers: number; postCovers: number } };

const withUses = { _count: { select: { projectCovers: true, postCovers: true } } } as const;

@Injectable()
export class MediaRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.MediaCreateInput): Promise<Media> {
    return this.prisma.media.create({ data });
  }

  findById(id: number): Promise<MediaWithUses | null> {
    return this.prisma.media.findUnique({ where: { id }, include: withUses });
  }

  findReadyByKey(key: string): Promise<Media | null> {
    return this.prisma.media.findFirst({ where: { key, status: 'READY' } });
  }

  findLatestReady(kind: MediaKind): Promise<Media | null> {
    return this.prisma.media.findFirst({
      where: { kind, status: 'READY' },
      orderBy: { createdAt: 'desc' },
    });
  }

  findReadyPage(
    kind: MediaKind,
    page: { skip: number; take: number },
  ): Promise<[MediaWithUses[], number]> {
    const where = { kind, status: 'READY' as const };
    return this.prisma.$transaction([
      this.prisma.media.findMany({
        where,
        include: withUses,
        orderBy: { createdAt: 'desc' },
        ...page,
      }),
      this.prisma.media.count({ where }),
    ]);
  }

  async countReadyImages(ids: number[]): Promise<number> {
    return this.prisma.media.count({ where: { id: { in: ids }, kind: 'IMAGE', status: 'READY' } });
  }

  findStalePending(before: Date): Promise<Media[]> {
    return this.prisma.media.findMany({ where: { status: 'PENDING', createdAt: { lt: before } } });
  }

  update(id: number, data: Prisma.MediaUpdateInput): Promise<Media> {
    return this.prisma.media.update({ where: { id }, data });
  }

  async delete(id: number): Promise<void> {
    await this.prisma.media.delete({ where: { id } });
  }
}
