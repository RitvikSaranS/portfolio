import { Module } from '@nestjs/common';
import {
  AdminSubscribersController,
  AdminTestEmailController,
} from './admin-newsletter.controller.js';
import { AnnouncementsRepository } from './announcements.repository.js';
import { NewsletterController } from './newsletter.controller.js';
import { NewsletterService } from './newsletter.service.js';
import { SubscribersRepository } from './subscribers.repository.js';

@Module({
  controllers: [NewsletterController, AdminSubscribersController, AdminTestEmailController],
  providers: [NewsletterService, SubscribersRepository, AnnouncementsRepository],
})
export class NewsletterModule {}
