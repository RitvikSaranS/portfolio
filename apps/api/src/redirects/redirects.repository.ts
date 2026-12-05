import { Injectable } from '@nestjs/common';
import type { RedirectEntity } from '@portfolio/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { liveWhere } from '../common/publishing/visibility.js';

@Injectable()
export class RedirectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** The current slug of the live item an old slug pointed to, if any. */
  async findLiveTarget(
    entity: RedirectEntity,
    fromSlug: string,
    now: Date,
  ): Promise<string | null> {
    const redirect = await this.prisma.slugRedirect.findUnique({
      where: { entity_fromSlug: { entity, fromSlug } },
    });
    if (!redirect) return null;
    const where = { id: redirect.entityId, ...liveWhere(now) };
    const select = { slug: true } as const;
    const target =
      entity === 'project'
        ? await this.prisma.project.findFirst({ where, select })
        : await this.prisma.post.findFirst({ where, select });
    return target?.slug ?? null;
  }
}
