import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Category, Prisma } from '../generated/prisma/client.js';
import { liveWhere } from '../common/publishing/visibility.js';

export type CategoryWithCounts = Category & { _count: { projects: number; posts: number } };

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Counts only live items, for the public site. */
  findAllWithLiveCounts(now: Date): Promise<CategoryWithCounts[]> {
    const live = liveWhere(now);
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { projects: { where: live }, posts: { where: live } } } },
    });
  }

  /** Counts every item regardless of state, for the admin. */
  findAllWithCounts(): Promise<CategoryWithCounts[]> {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { projects: true, posts: true } } },
    });
  }

  findById(id: number): Promise<CategoryWithCounts | null> {
    return this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { projects: true, posts: true } } },
    });
  }

  countByIds(ids: number[]): Promise<number> {
    return this.prisma.category.count({ where: { id: { in: ids } } });
  }

  create(data: Prisma.CategoryCreateInput): Promise<Category> {
    return this.prisma.category.create({ data });
  }

  update(id: number, data: Prisma.CategoryUpdateInput): Promise<Category> {
    return this.prisma.category.update({ where: { id }, data });
  }

  async delete(id: number): Promise<void> {
    await this.prisma.category.delete({ where: { id } });
  }

  /** Moves every project and post from one category to another, then deletes the first. */
  async merge(fromId: number, intoId: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const source = await tx.category.findUniqueOrThrow({
        where: { id: fromId },
        select: { projects: { select: { id: true } }, posts: { select: { id: true } } },
      });
      await tx.category.update({
        where: { id: intoId },
        data: {
          projects: { connect: source.projects },
          posts: { connect: source.posts },
        },
      });
      await tx.category.delete({ where: { id: fromId } });
    });
  }
}
