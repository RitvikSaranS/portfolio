import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { liveWhere } from '../common/publishing/visibility.js';

const select = {
  id: true,
  slug: true,
  title: true,
  categories: { select: { name: true }, orderBy: { name: 'asc' } },
  coverImage: { select: { key: true, alt: true, status: true } },
} as const;

/** Content as the announcement emails need it (spec 001, 7.4). */
@Injectable()
export class AnnouncementsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPost(id: number) {
    return this.prisma.post.findUnique({
      where: { id },
      select: {
        ...select,
        excerpt: true,
        content: true,
        seriesOrder: true,
        project: { select: { title: true } },
      },
    });
  }

  findProject(id: number) {
    return this.prisma.project.findUnique({
      where: { id },
      select: { ...select, summary: true, type: true, company: true, highlights: true },
    });
  }

  findLatestLivePosts(take: number, now: Date) {
    return this.prisma.post.findMany({
      where: liveWhere(now),
      orderBy: { publishedAt: 'desc' },
      select: { slug: true, title: true, excerpt: true },
      take,
    });
  }
}
