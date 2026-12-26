import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { CookiesService } from './cookies.service.js';
import { setCurrentAuth } from './current-auth.js';
import { SessionsService } from './sessions.service.js';

/** `Authorization: Bearer <token>`, as sent by scripts with an API token. */
function bearerToken(request: Request): string | undefined {
  return /^Bearer\s+(\S+)$/i.exec(request.header('authorization') ?? '')?.[1];
}

/** Allows a request only with a valid session: an API token, or the session cookie. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionsService,
    private readonly cookies: CookiesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const session = await this.sessions.validate(
      bearerToken(request) ?? this.cookies.readSession(request),
    );
    if (!session) throw new UnauthorizedException('Sign in to continue');
    setCurrentAuth(request, session);
    return true;
  }
}
