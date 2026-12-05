import { Injectable, Logger } from '@nestjs/common';
import type { AuditEntry, Paginated, PaginationQuery } from '@portfolio/shared';
import type { Prisma } from '../generated/prisma/client.js';
import type { ClientInfo } from '../common/http/client-info.js';
import { paginate, toSkipTake } from '../common/utils/pagination.js';
import { AuditRepository } from './audit.repository.js';

export interface AuditEvent {
  action: string;
  userId?: number | null;
  entity?: string;
  entityId?: number;
  client?: ClientInfo;
  metadata?: Prisma.InputJsonValue;
}

/** Records who did what, from where (spec 001, 11.8). Never fails the request it describes. */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly audit: AuditRepository) {}

  async record(event: AuditEvent): Promise<void> {
    try {
      await this.audit.create({
        action: event.action,
        userId: event.userId ?? null,
        entity: event.entity ?? null,
        entityId: event.entityId ?? null,
        ip: event.client?.ip ?? null,
        userAgent: event.client?.userAgent ?? null,
        metadata: event.metadata,
      });
    } catch (error) {
      this.logger.error(`Could not record audit event ${event.action}`, error as Error);
    }
  }

  async list(query: PaginationQuery): Promise<Paginated<AuditEntry>> {
    const [items, total] = await this.audit.findPage(toSkipTake(query));
    return paginate(
      items.map((item) => ({
        id: item.id,
        action: item.action,
        entity: item.entity,
        entityId: item.entityId,
        ip: item.ip,
        userAgent: item.userAgent,
        metadata: item.metadata,
        createdAt: item.createdAt.toISOString(),
      })),
      total,
      query,
    );
  }
}
