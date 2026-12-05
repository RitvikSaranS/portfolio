import { Module } from '@nestjs/common';
import { RedirectsController } from './redirects.controller.js';
import { RedirectsRepository } from './redirects.repository.js';
import { RedirectsService } from './redirects.service.js';

@Module({
  controllers: [RedirectsController],
  providers: [RedirectsService, RedirectsRepository],
})
export class RedirectsModule {}
