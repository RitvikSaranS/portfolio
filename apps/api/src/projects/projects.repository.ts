import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma, Project } from '../generated/prisma/client.js';

export interface ProjectFilter {
  featured?: boolean;
}

/** Data access for projects. The only class here that talks to Prisma. */
@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(
    filter: ProjectFilter,
    page: { skip: number; take: number },
  ): Promise<[Project[], number]> {
    const where: Prisma.ProjectWhereInput = { featured: filter.featured };
    return this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { startedAt: 'desc' }],
        ...page,
      }),
      this.prisma.project.count({ where }),
    ]);
  }

  findBySlug(slug: string): Promise<Project | null> {
    return this.prisma.project.findUnique({ where: { slug } });
  }

  create(data: Prisma.ProjectCreateInput): Promise<Project> {
    return this.prisma.project.create({ data });
  }

  update(slug: string, data: Prisma.ProjectUpdateInput): Promise<Project> {
    return this.prisma.project.update({ where: { slug }, data });
  }

  async delete(slug: string): Promise<void> {
    await this.prisma.project.delete({ where: { slug } });
  }
}
