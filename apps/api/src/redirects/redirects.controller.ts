import { Controller, Get, Param } from '@nestjs/common';
import {
  redirectEntitySchema,
  slugSchema,
  type RedirectEntity,
  type SlugRedirectTarget,
} from '@portfolio/shared';
import { RedirectsService } from './redirects.service.js';

/** Lets the website send old links (after a slug change) to the new URL. */
@Controller('redirects')
export class RedirectsController {
  constructor(private readonly redirectsService: RedirectsService) {}

  @Get(':entity/:slug')
  find(
    @Param('entity', { schema: redirectEntitySchema }) entity: RedirectEntity,
    @Param('slug', { schema: slugSchema }) slug: string,
  ): Promise<SlugRedirectTarget> {
    return this.redirectsService.find(entity, slug);
  }
}
