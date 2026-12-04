import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { Env } from '../../config/env.js';

export const API_KEY_HEADER = 'x-api-key';

/** Allows a request only when it carries the admin API key. */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const provided = request.header(API_KEY_HEADER);
    const expected = this.config.get('ADMIN_API_KEY', { infer: true });

    if (!provided || !safeEqual(provided, expected)) {
      throw new UnauthorizedException('A valid API key is required');
    }
    return true;
  }
}

/** Constant-time comparison so response timing does not leak the key. */
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
