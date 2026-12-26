import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import {
  apiTokenRequestSchema,
  changePasswordSchema,
  loginSchema,
  type ApiToken,
  type ApiTokenRequest,
  type AuthProviders,
  type ChangePasswordInput,
  type LoginInput,
  type Me,
  type SessionInfo,
} from '@portfolio/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import { clientInfo } from '../common/http/client-info.js';
import type { Env } from '../config/env.js';
import { AuthService, toMe } from './auth.service.js';
import { CookiesService } from './cookies.service.js';
import { CurrentAuth } from './current-auth.js';
import type { OAuthFlow } from './google-oidc.service.js';
import { SessionGuard } from './session.guard.js';
import { SessionsService, type ValidSession } from './sessions.service.js';

const MINUTE = 60_000;
const sessionIdSchema = z.string().regex(/^[a-f0-9]{64}$/);

/** Sign-in, sign-out and session management (spec 001, section 11). 20 requests a minute. */
@Controller('auth')
@Throttle({ default: { limit: 20, ttl: MINUTE } })
export class AuthController {
  private readonly siteOrigin: string;

  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
    private readonly cookies: CookiesService,
    private readonly audit: AuditService,
    config: ConfigService<Env, true>,
  ) {
    this.siteOrigin = config.get('SITE_ORIGIN', { infer: true });
  }

  @Get('providers')
  providers(): AuthProviders {
    return { google: this.auth.googleEnabled, password: true };
  }

  /** Step 1 of Google sign-in: off to Google, with the flow state in a signed cookie. */
  @Get('google')
  async google(@Res() response: Response): Promise<void> {
    if (!this.auth.googleEnabled) {
      response.redirect(`${this.siteOrigin}/admin/login?error=google-unavailable`);
      return;
    }
    const { url, flow } = await this.auth.startGoogle();
    this.cookies.setOAuthFlow(response, JSON.stringify(flow));
    response.redirect(url);
  }

  /** Step 2: Google sends the browser back here with a code. */
  @Get('google/callback')
  async googleCallback(@Req() request: Request, @Res() response: Response): Promise<void> {
    const raw = this.cookies.readOAuthFlow(request);
    this.cookies.clearOAuthFlow(response);
    const flow = raw ? (JSON.parse(raw) as OAuthFlow) : null;
    const query = request.originalUrl.includes('?')
      ? request.originalUrl.slice(request.originalUrl.indexOf('?'))
      : '';
    const token = flow ? await this.auth.finishGoogle(query, flow, clientInfo(request)) : null;
    if (!token) {
      response.redirect(`${this.siteOrigin}/admin/login?error=google`);
      return;
    }
    this.cookies.setSession(response, token);
    response.redirect(`${this.siteOrigin}/admin`);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: MINUTE } })
  async login(
    @Body({ schema: loginSchema }) input: LoginInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Me> {
    const { token, user } = await this.auth.loginWithPassword(input, clientInfo(request));
    this.cookies.setSession(response, token);
    return toMe(user);
  }

  /**
   * An API token for scripts and tools (send it as `Authorization: Bearer <token>`).
   * Shown once. Revoke it under Security, or with POST /auth/logout using the token.
   */
  @Post('token')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: MINUTE } })
  createToken(
    @Body({ schema: apiTokenRequestSchema }) input: ApiTokenRequest,
    @Req() request: Request,
  ): Promise<ApiToken> {
    return this.auth.createApiToken(input, clientInfo(request));
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async logout(
    @CurrentAuth() auth: ValidSession,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessions.revoke(auth.id);
    this.cookies.clearSession(response);
    await this.audit.record({
      action: 'LOGOUT',
      userId: auth.user.id,
      client: clientInfo(request),
    });
  }

  @Post('logout-all')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async logoutAll(
    @CurrentAuth() auth: ValidSession,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.sessions.revokeAll(auth.user.id);
    this.cookies.clearSession(response);
    await this.audit.record({
      action: 'LOGOUT_ALL',
      userId: auth.user.id,
      client: clientInfo(request),
    });
  }

  @Get('me')
  @UseGuards(SessionGuard)
  me(@CurrentAuth() auth: ValidSession): Me {
    return toMe(auth.user);
  }

  @Get('sessions')
  @UseGuards(SessionGuard)
  listSessions(@CurrentAuth() auth: ValidSession): Promise<SessionInfo[]> {
    return this.sessions.list(auth.user.id, auth.id);
  }

  @Delete('sessions/:id')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  async revokeSession(
    @CurrentAuth() auth: ValidSession,
    @Param('id', { schema: sessionIdSchema }) id: string,
    @Req() request: Request,
  ): Promise<void> {
    if (!(await this.sessions.revoke(id, auth.user.id)))
      throw new NotFoundException('Session not found');
    await this.audit.record({
      action: 'SESSION_REVOKED',
      userId: auth.user.id,
      client: clientInfo(request),
    });
  }

  @Post('password')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  changePassword(
    @CurrentAuth() auth: ValidSession,
    @Body({ schema: changePasswordSchema }) input: ChangePasswordInput,
    @Req() request: Request,
  ): Promise<void> {
    return this.auth.changePassword(
      auth.user,
      auth.id,
      input.currentPassword,
      input.newPassword,
      clientInfo(request),
    );
  }
}
