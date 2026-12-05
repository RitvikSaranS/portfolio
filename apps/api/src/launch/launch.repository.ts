import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { liveWhere } from '../common/publishing/visibility.js';

export type LaunchEntity = 'project' | 'post';

export interface DueItem {
  entity: LaunchEntity;
  id: number;
  slug: string;
  title: string;
  notifySubscribers: boolean;
  /** For a series post: its project's slug, whose page lists the series. */
  projectSlug: string | null;
}

/** Items that are live but whose go-live side effects haven't run yet. */
@Injectable()
export class LaunchRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findDue(now: Date): Promise<DueItem[]> {
    const where = { ...liveWhere(now), launchedAt: null };
    const select = { id: true, slug: true, title: true, notifySubscribers: true } as const;
    const [projects, posts] = await Promise.all([
      this.prisma.project.findMany({ where, select }),
      this.prisma.post.findMany({
        where,
        select: { ...select, project: { select: { slug: true } } },
      }),
    ]);
    return [
      ...projects.map((project) => ({ entity: 'project' as const, ...project, projectSlug: null })),
      ...posts.map(({ project, ...post }) => ({
        entity: 'post' as const,
        ...post,
        projectSlug: project?.slug ?? null,
      })),
    ];
  }

  /** Sets launchedAt only if no one else has: true means this caller owns the launch. */
  async claim(entity: LaunchEntity, id: number, now: Date): Promise<boolean> {
    const where = { id, launchedAt: null };
    const data = { launchedAt: now };
    const { count } =
      entity === 'project'
        ? await this.prisma.project.updateMany({ where, data })
        : await this.prisma.post.updateMany({ where, data });
    return count === 1;
  }
}
