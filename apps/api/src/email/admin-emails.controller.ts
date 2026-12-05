import { Controller, Get, Query } from '@nestjs/common';
import {
  listEmailsQuerySchema,
  type AdminEmail,
  type ListEmailsQuery,
  type Paginated,
} from '@portfolio/shared';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { EmailService } from './email.service.js';

/** Admin: what was sent, what's waiting, what failed. */
@Controller('admin/emails')
@AdminOnly()
export class AdminEmailsController {
  constructor(private readonly emailService: EmailService) {}

  @Get()
  list(
    @Query({ schema: listEmailsQuerySchema }) query: ListEmailsQuery,
  ): Promise<Paginated<AdminEmail>> {
    return this.emailService.list(query);
  }
}
