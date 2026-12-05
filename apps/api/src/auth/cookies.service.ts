import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../config/env.js';
import { cookieNames, OAUTH_FLOW_MS, SESSION_ABSOLUTE_MS } from './auth.constants.js';

/** Reads and writes the auth cookies with consistent, strict attributes. */
@Injectable()
export class CookiesService {
  private readonly secure: boolean;
  readonly names: ReturnType<typeof cookieNames>;

  constructor(config: ConfigService<Env, true>) {
    this.secure = config.get('SITE_ORIGIN', { infer: true }).startsWith('https://');
    this.names = cookieNames(this.secure);
  }

  private options(maxAge: number): CookieOptions {
    return { httpOnly: true, secure: this.secure, sameSite: 'lax', path: '/', maxAge };
  }

  readSession(request: Request): string | undefined {
    return (request.cookies as Record<string, string> | undefined)?.[this.names.session];
  }

  setSession(response: Response, token: string): void {
    response.cookie(this.names.session, token, this.options(SESSION_ABSOLUTE_MS));
  }

  clearSession(response: Response): void {
    response.clearCookie(this.names.session, this.options(0));
  }

  /** The Google sign-in state, signed so it can't be altered. */
  readOAuthFlow(request: Request): string | undefined {
    const value = (request.signedCookies as Record<string, unknown> | undefined)?.[
      this.names.oauthFlow
    ];
    return typeof value === 'string' ? value : undefined;
  }

  setOAuthFlow(response: Response, value: string): void {
    response.cookie(this.names.oauthFlow, value, { ...this.options(OAUTH_FLOW_MS), signed: true });
  }

  clearOAuthFlow(response: Response): void {
    response.clearCookie(this.names.oauthFlow, this.options(0));
  }
}
