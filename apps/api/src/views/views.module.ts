import { Module } from '@nestjs/common';
import { AdminViewsController } from './admin-views.controller.js';
import { ViewsController } from './views.controller.js';
import { ViewsRepository } from './views.repository.js';
import { ViewsService } from './views.service.js';

@Module({
  controllers: [ViewsController, AdminViewsController],
  providers: [ViewsService, ViewsRepository],
})
export class ViewsModule {}
