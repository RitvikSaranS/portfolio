import { Injectable, NotFoundException } from '@nestjs/common';
import type { RedirectEntity, SlugRedirectTarget } from '@portfolio/shared';
import { RedirectsRepository } from './redirects.repository.js';

@Injectable()
export class RedirectsService {
  constructor(private readonly redirects: RedirectsRepository) {}

  async find(entity: RedirectEntity, slug: string): Promise<SlugRedirectTarget> {
    const target = await this.redirects.findLiveTarget(entity, slug, new Date());
    if (!target) throw new NotFoundException('No redirect for this slug');
    return { slug: target };
  }
}
