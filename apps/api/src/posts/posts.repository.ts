import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Post, Prisma } from '../generated/prisma/client.js';

export interface PostFilter {
  tag?: string;
}

/** Data access for posts. Public reads only ever see published posts. */
@Injectable()
export class PostsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPublished(
    filter: PostFilter,
    page: { skip: number; take: number },
  ): Promise<[Post[], number]> {
    const where: Prisma.PostWhereInput = {
      ...publishedWhere(),
      ...(filter.tag ? { tags: { has: filter.tag } } : {}),
    };
    return this.prisma.$transaction([
      this.prisma.post.findMany({ where, orderBy: { publishedAt: 'desc' }, ...page }),
      this.prisma.post.count({ where }),
    ]);
  }

  findPublishedBySlug(slug: string): Promise<Post | null> {
    return this.prisma.post.findFirst({ where: { slug, ...publishedWhere() } });
  }

  findBySlug(slug: string): Promise<Post | null> {
    return this.prisma.post.findUnique({ where: { slug } });
  }

  create(data: Prisma.PostCreateInput): Promise<Post> {
    return this.prisma.post.create({ data });
  }

  update(slug: string, data: Prisma.PostUpdateInput): Promise<Post> {
    return this.prisma.post.update({ where: { slug }, data });
  }

  async delete(slug: string): Promise<void> {
    await this.prisma.post.delete({ where: { slug } });
  }
}

/** A post is public once it is PUBLISHED and its publish date has arrived. */
function publishedWhere(): Prisma.PostWhereInput {
  return { status: 'PUBLISHED', publishedAt: { lte: new Date() } };
}
