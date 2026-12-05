import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { CookiesService } from './cookies.service.js';
import { setCurrentAuth } from './current-auth.js';
import { SessionsService } from './sessions.service.js';

/** Allows a request only with a valid session cookie. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionsService,
    private readonly cookies: CookiesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const session = await this.sessions.validate(this.cookies.readSession(request));
    if (!session) throw new UnauthorizedException('Sign in to continue');
    setCurrentAuth(request, session);
    return true;
  }
}
