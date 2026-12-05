import { Controller, Get, Query } from '@nestjs/common';
import {
  paginationQuerySchema,
  type AuditEntry,
  type Paginated,
  type PaginationQuery,
} from '@portfolio/shared';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { AuditService } from './audit.service.js';

@Controller('admin/audit-log')
@AdminOnly()
export class AdminAuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  list(
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ): Promise<Paginated<AuditEntry>> {
    return this.auditService.list(query);
  }
}
