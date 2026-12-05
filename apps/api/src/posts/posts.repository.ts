import { Injectable } from '@nestjs/common';
import type { ContentState } from '@portfolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Post, Prisma } from '../generated/prisma/client.js';
import { liveWhere, stateWhere } from '../common/publishing/visibility.js';

const withCategories = {
  categories: { orderBy: { name: 'asc' } },
  coverImage: true,
} satisfies Prisma.PostInclude;

const withAdminRelations = {
  categories: { select: { id: true } },
  coverImage: true,
  project: { select: { id: true, title: true } },
} satisfies Prisma.PostInclude;

export type PostWithCategories = Prisma.PostGetPayload<{ include: typeof withCategories }>;
export type PostWithAdminRelations = Prisma.PostGetPayload<{ include: typeof withAdminRelations }>;

export interface PublicPostFilter {
  tech: string[];
  q?: string;
  projectSlug?: string;
}

export interface AdminPostFilter {
  state?: ContentState;
  q?: string;
}

/** Data access for posts. Public reads only ever see live posts. */
@Injectable()
export class PostsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findLive(
    filter: PublicPostFilter,
    page: { skip: number; take: number },
    now: Date,
  ): Promise<[PostWithCategories[], number]> {
    const where: Prisma.PostWhereInput = {
      ...liveWhere(now),
      ...(filter.q ? { title: { contains: filter.q, mode: 'insensitive' } } : {}),
      ...(filter.projectSlug ? { project: { slug: filter.projectSlug, ...liveWhere(now) } } : {}),
      AND: filter.tech.map((slug) => ({ categories: { some: { slug } } })),
    };
    return this.prisma.$transaction([
      this.prisma.post.findMany({
        where,
        include: withCategories,
        orderBy: { publishedAt: 'desc' },
        ...page,
      }),
      this.prisma.post.count({ where }),
    ]);
  }

  findLiveBySlug(slug: string, now: Date): Promise<PostWithCategories | null> {
    return this.prisma.post.findFirst({
      where: { slug, ...liveWhere(now) },
      include: withCategories,
    });
  }

  /** The live project a post belongs to and that project's live series, in part order. */
  async findLiveSeries(
    projectId: number,
    now: Date,
  ): Promise<{ project: { slug: string; title: string }; posts: Post[] } | null> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, ...liveWhere(now) },
      select: { slug: true, title: true },
    });
    if (!project) return null;
    const posts = await this.prisma.post.findMany({
      where: { projectId, ...liveWhere(now) },
      orderBy: [{ seriesOrder: { sort: 'asc', nulls: 'last' } }, { publishedAt: 'asc' }],
    });
    return { project, posts };
  }

  async findForAdmin(
    filter: AdminPostFilter,
    page: { skip: number; take: number },
    now: Date,
  ): Promise<[PostWithAdminRelations[], number]> {
    const where: Prisma.PostWhereInput = {
      ...(filter.state ? stateWhere(filter.state, now) : {}),
      ...(filter.q ? { title: { contains: filter.q, mode: 'insensitive' } } : {}),
    };
    return this.prisma.$transaction([
      this.prisma.post.findMany({
        where,
        include: withAdminRelations,
        orderBy: { updatedAt: 'desc' },
        ...page,
      }),
      this.prisma.post.count({ where }),
    ]);
  }

  findByIdForAdmin(id: number): Promise<PostWithAdminRelations | null> {
    return this.prisma.post.findUnique({ where: { id }, include: withAdminRelations });
  }

  /** Any state: used by preview links. */
  findByIdWithCategories(id: number): Promise<PostWithCategories | null> {
    return this.prisma.post.findUnique({ where: { id }, include: withCategories });
  }

  /** Invalidates every preview link shared so far. */
  async bumpPreviewVersion(id: number): Promise<void> {
    await this.prisma.post.update({ where: { id }, data: { previewVersion: { increment: 1 } } });
  }

  async create(data: Prisma.PostCreateInput): Promise<number> {
    return (await this.prisma.post.create({ data, select: { id: true } })).id;
  }

  /**
   * Updates a post. When `redirectFrom` is given (a live post changed its slug),
   * the old slug is recorded in the same transaction so old links keep working.
   */
  async update(id: number, data: Prisma.PostUpdateInput, redirectFrom?: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.post.update({ where: { id }, data });
      if (redirectFrom && typeof data.slug === 'string') {
        await tx.slugRedirect.deleteMany({ where: { entity: 'post', fromSlug: data.slug } });
        await tx.slugRedirect.upsert({
          where: { entity_fromSlug: { entity: 'post', fromSlug: redirectFrom } },
          create: { entity: 'post', fromSlug: redirectFrom, entityId: id },
          update: { entityId: id },
        });
      }
    });
  }

  async delete(id: number): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.post.delete({ where: { id } }),
      this.prisma.slugRedirect.deleteMany({ where: { entity: 'post', entityId: id } }),
    ]);
  }
}
