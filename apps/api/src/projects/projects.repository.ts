import { Injectable } from '@nestjs/common';
import type { ContentState, ProjectType } from '@portfolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Post, Prisma } from '../generated/prisma/client.js';
import { liveWhere, stateWhere } from '../common/publishing/visibility.js';

const withCategories = {
  categories: { orderBy: { name: 'asc' } },
  coverImage: true,
} satisfies Prisma.ProjectInclude;

const withAdminRelations = {
  categories: { select: { id: true } },
  coverImage: true,
  posts: {
    select: { id: true, title: true, seriesOrder: true, status: true, publishedAt: true },
    orderBy: [{ seriesOrder: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
  },
} satisfies Prisma.ProjectInclude;

export type ProjectWithCategories = Prisma.ProjectGetPayload<{ include: typeof withCategories }>;
export type ProjectWithAdminRelations = Prisma.ProjectGetPayload<{
  include: typeof withAdminRelations;
}>;

export interface PublicProjectFilter {
  type?: ProjectType;
  tech: string[];
  q?: string;
  featured?: boolean;
}

export interface AdminProjectFilter {
  state?: ContentState;
  q?: string;
}

const PUBLIC_ORDER: Prisma.ProjectOrderByWithRelationInput[] = [
  { featured: 'desc' },
  { sortOrder: 'asc' },
  { publishedAt: 'desc' },
];

/** Data access for projects. The only class here that talks to Prisma about projects. */
@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findLive(
    filter: PublicProjectFilter,
    page: { skip: number; take: number },
    now: Date,
  ): Promise<[ProjectWithCategories[], number]> {
    const where: Prisma.ProjectWhereInput = {
      ...liveWhere(now),
      type: filter.type,
      featured: filter.featured,
      ...(filter.q ? { title: { contains: filter.q, mode: 'insensitive' } } : {}),
      AND: filter.tech.map((slug) => ({ categories: { some: { slug } } })),
    };
    return this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        include: withCategories,
        orderBy: PUBLIC_ORDER,
        ...page,
      }),
      this.prisma.project.count({ where }),
    ]);
  }

  async countLiveByType(now: Date): Promise<Record<ProjectType, number>> {
    const groups = await this.prisma.project.groupBy({
      by: ['type'],
      where: liveWhere(now),
      _count: { _all: true },
    });
    const counts: Record<ProjectType, number> = { PROFESSIONAL: 0, PERSONAL: 0 };
    for (const group of groups) counts[group.type] = group._count._all;
    return counts;
  }

  findLiveBySlug(slug: string, now: Date): Promise<ProjectWithCategories | null> {
    return this.prisma.project.findFirst({
      where: { slug, ...liveWhere(now) },
      include: withCategories,
    });
  }

  /** Live posts in a project's series, in part order. */
  findLiveSeries(projectId: number, now: Date): Promise<Post[]> {
    return this.prisma.post.findMany({
      where: { projectId, ...liveWhere(now) },
      orderBy: [{ seriesOrder: { sort: 'asc', nulls: 'last' } }, { publishedAt: 'asc' }],
    });
  }

  async findForAdmin(
    filter: AdminProjectFilter,
    page: { skip: number; take: number },
    now: Date,
  ): Promise<[ProjectWithAdminRelations[], number]> {
    const where: Prisma.ProjectWhereInput = {
      ...(filter.state ? stateWhere(filter.state, now) : {}),
      ...(filter.q ? { title: { contains: filter.q, mode: 'insensitive' } } : {}),
    };
    return this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        include: withAdminRelations,
        orderBy: { updatedAt: 'desc' },
        ...page,
      }),
      this.prisma.project.count({ where }),
    ]);
  }

  findByIdForAdmin(id: number): Promise<ProjectWithAdminRelations | null> {
    return this.prisma.project.findUnique({ where: { id }, include: withAdminRelations });
  }

  async exists(id: number): Promise<boolean> {
    return (await this.prisma.project.count({ where: { id } })) > 0;
  }

  /** Any state: used by preview links. */
  findByIdWithCategories(id: number): Promise<ProjectWithCategories | null> {
    return this.prisma.project.findUnique({ where: { id }, include: withCategories });
  }

  /** Invalidates every preview link shared so far. */
  async bumpPreviewVersion(id: number): Promise<void> {
    await this.prisma.project.update({ where: { id }, data: { previewVersion: { increment: 1 } } });
  }

  async create(data: Prisma.ProjectCreateInput): Promise<number> {
    return (await this.prisma.project.create({ data, select: { id: true } })).id;
  }

  /**
   * Updates a project. When `redirectFrom` is given (a live project changed its slug),
   * the old slug is recorded in the same transaction so old links keep working.
   */
  async update(id: number, data: Prisma.ProjectUpdateInput, redirectFrom?: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.project.update({ where: { id }, data });
      if (redirectFrom && typeof data.slug === 'string') {
        // Renaming back to an old slug: that redirect would now point at itself.
        await tx.slugRedirect.deleteMany({ where: { entity: 'project', fromSlug: data.slug } });
        await tx.slugRedirect.upsert({
          where: { entity_fromSlug: { entity: 'project', fromSlug: redirectFrom } },
          create: { entity: 'project', fromSlug: redirectFrom, entityId: id },
          update: { entityId: id },
        });
      }
    });
  }

  /** Deletes a project. Its series posts go with it (database cascade). */
  async delete(id: number): Promise<{ id: number; title: string }[]> {
    return this.prisma.$transaction(async (tx) => {
      const posts = await tx.post.findMany({
        where: { projectId: id },
        select: { id: true, title: true },
      });
      await tx.project.delete({ where: { id } });
      await tx.slugRedirect.deleteMany({
        where: {
          OR: [
            { entity: 'project', entityId: id },
            { entity: 'post', entityId: { in: posts.map((post) => post.id) } },
          ],
        },
      });
      return posts;
    });
  }
}
