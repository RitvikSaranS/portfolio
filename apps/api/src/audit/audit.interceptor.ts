import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { tap, type Observable } from 'rxjs';
import { currentAuth } from '../auth/current-auth.js';
import { clientInfo } from '../common/http/client-info.js';
import { AuditService } from './audit.service.js';
import { AUDITED, type AuditedOptions } from './audited.decorator.js';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const options = this.reflector.get<AuditedOptions | undefined>(AUDITED, context.getHandler());
    if (!options) return next.handle();
    const request = context.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      tap((result) => {
        const fromResult = (result as { id?: unknown } | undefined)?.id;
        const entityId = typeof fromResult === 'number' ? fromResult : Number(request.params['id']);
        void this.audit.record({
          action:
            typeof options.action === 'function' ? options.action(request, result) : options.action,
          userId: currentAuth(request)?.user.id,
          entity: options.entity,
          entityId: Number.isInteger(entityId) ? entityId : undefined,
          client: clientInfo(request),
        });
      }),
    );
  }
}
