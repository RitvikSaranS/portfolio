import { SetMetadata, UseInterceptors, applyDecorators } from '@nestjs/common';
import type { Request } from 'express';
import { AuditInterceptor } from './audit.interceptor.js';

export const AUDITED = 'audited';

export interface AuditedOptions {
  entity: string;
  /** A fixed action, or one derived from the request or the handler's result. */
  action: string | ((request: Request, result: unknown) => string);
}

/** Records an audit event after the handler succeeds. */
export const Audited = (options: AuditedOptions) =>
  applyDecorators(SetMetadata(AUDITED, options), UseInterceptors(AuditInterceptor));
