import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { ValidSession } from './sessions.service.js';

const AUTH = Symbol('auth');

type RequestWithAuth = Request & { [AUTH]?: ValidSession };

export function setCurrentAuth(request: Request, auth: ValidSession): void {
  (request as RequestWithAuth)[AUTH] = auth;
}

export function currentAuth(request: Request): ValidSession | undefined {
  return (request as RequestWithAuth)[AUTH];
}

/** The signed-in session (set by SessionGuard). */
export const CurrentAuth = createParamDecorator(
  (_data: unknown, context: ExecutionContext): ValidSession => {
    const auth = currentAuth(context.switchToHttp().getRequest<Request>());
    if (!auth) throw new Error('CurrentAuth used on a route without SessionGuard');
    return auth;
  },
);
