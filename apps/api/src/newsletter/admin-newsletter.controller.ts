import { Controller, Delete, Get, Header, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  idSchema,
  listSubscribersQuerySchema,
  type AdminSubscriber,
  type ListSubscribersQuery,
  type Paginated,
  type SubscriberCounts,
  type TestEmailResult,
} from '@portfolio/shared';
import { Audited } from '../audit/audited.decorator.js';
import { CurrentAuth } from '../auth/current-auth.js';
import type { ValidSession } from '../auth/sessions.service.js';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { NewsletterService } from './newsletter.service.js';

@Controller('admin/subscribers')
@AdminOnly()
export class AdminSubscribersController {
  constructor(private readonly newsletter: NewsletterService) {}

  @Get()
  list(
    @Query({ schema: listSubscribersQuerySchema }) query: ListSubscribersQuery,
  ): Promise<Paginated<AdminSubscriber>> {
    return this.newsletter.list(query);
  }

  @Get('counts')
  counts(): Promise<SubscriberCounts> {
    return this.newsletter.counts();
  }

  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="subscribers.csv"')
  @Audited({ entity: 'subscriber', action: 'SUBSCRIBERS_EXPORTED' })
  export(): Promise<string> {
    return this.newsletter.exportCsv();
  }

  /** Deletes the subscriber completely (unsubscribing keeps the address so it's never emailed). */
  @Delete(':id')
  @HttpCode(204)
  @Audited({ entity: 'subscriber', action: 'SUBSCRIBER_DELETED' })
  async remove(@Param('id', { schema: idSchema }) id: number): Promise<void> {
    await this.newsletter.remove(id);
  }
}

/** Admin: send the announcement for an item to yourself only. */
@Controller('admin')
@AdminOnly()
export class AdminTestEmailController {
  constructor(private readonly newsletter: NewsletterService) {}

  @Post('projects/:id/test-email')
  @HttpCode(200)
  projectTest(
    @Param('id', { schema: idSchema }) id: number,
    @CurrentAuth() auth: ValidSession,
  ): Promise<TestEmailResult> {
    return this.newsletter.sendTest('project', id, auth.user.email);
  }

  @Post('posts/:id/test-email')
  @HttpCode(200)
  postTest(
    @Param('id', { schema: idSchema }) id: number,
    @CurrentAuth() auth: ValidSession,
  ): Promise<TestEmailResult> {
    return this.newsletter.sendTest('post', id, auth.user.email);
  }
}
