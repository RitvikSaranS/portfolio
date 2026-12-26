import { Controller, Get, Query } from '@nestjs/common';
import { viewStatsQuerySchema, type ViewStats, type ViewStatsQuery } from '@portfolio/shared';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { ViewsService } from './views.service.js';

@Controller('admin/views')
@AdminOnly()
export class AdminViewsController {
  constructor(private readonly viewsService: ViewsService) {}

  @Get()
  stats(@Query({ schema: viewStatsQuerySchema }) query: ViewStatsQuery): Promise<ViewStats> {
    return this.viewsService.stats(query.days);
  }
}
