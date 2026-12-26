import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  passwordPolicyError,
  type ApiToken,
  type ApiTokenRequest,
  type LoginInput,
  type Me,
} from '@portfolio/shared';
import type { User } from '../generated/prisma/client.js';
import { AuditService } from '../audit/audit.service.js';
import type { ClientInfo } from '../common/http/client-info.js';
import type { Env } from '../config/env.js';
import { EmailService } from '../email/email.service.js';
import { GoogleOidcService, type OAuthFlow } from './google-oidc.service.js';
import { CLEARED_LOCKOUT, isLocked, registerFailure } from './lockout.js';
import { PasswordService } from './password.service.js';
import { SessionsService } from './sessions.service.js';
import { UsersRepository } from './users.repository.js';

/** One message for every credential failure, so it never reveals which part was wrong. */
const INVALID_CREDENTIALS = 'Invalid credentials';

export function toMe(user: User): Me {
  return { username: user.username, email: user.email, googleLinked: user.googleSub !== null };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionsService,
    private readonly google: GoogleOidcService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Backup sign-in. Returns the session token. */
  async loginWithPassword(
    input: LoginInput,
    client: ClientInfo,
  ): Promise<{ token: string; user: User }> {
    const now = new Date();
    const user = await this.verifyPassword(input, client, now);
    const token = await this.sessions.create(user.id, 'password', client, now);
    await this.audit.record({
      action: 'LOGIN_SUCCESS',
      userId: user.id,
      client,
      metadata: { method: 'password' },
    });
    await this.sendSigninAlert(user, client, now);
    return { token, user };
  }

  /**
   * An API token for scripts: the same password checks, lockout and alert email as a
   * sign-in, but it lasts until its expiry (no idle timeout). Revocable like a session.
   */
  async createApiToken(input: ApiTokenRequest, client: ClientInfo): Promise<ApiToken> {
    const now = new Date();
    const user = await this.verifyPassword(input, client, now);
    const expiresAt = new Date(now.getTime() + input.expiresInDays * 24 * 60 * 60 * 1000);
    const token = await this.sessions.create(user.id, 'api', client, now, expiresAt);
    await this.audit.record({
      action: 'API_TOKEN_CREATED',
      userId: user.id,
      client,
      metadata: { expiresAt: expiresAt.toISOString() },
    });
    await this.sendSigninAlert(user, client, now);
    return { token, tokenType: 'Bearer', expiresAt: expiresAt.toISOString() };
  }

  /** Checks the username and password, with lockout. Returns the user, or throws 401/423. */
  private async verifyPassword(input: LoginInput, client: ClientInfo, now: Date): Promise<User> {
    const user = await this.users.findByUsername(input.username);

    if (!user?.passwordHash) {
      await this.passwords.verify(null, input.password); // same cost as a real check
      await this.audit.record({
        action: 'LOGIN_FAILURE',
        client,
        metadata: { method: 'password' },
      });
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (isLocked(user, now)) {
      await this.audit.record({
        action: 'LOGIN_FAILURE',
        userId: user.id,
        client,
        metadata: { locked: true },
      });
      throw new HttpException(
        'Too many failed attempts. Try again in 15 minutes.',
        HttpStatus.LOCKED,
      );
    }
    if (!(await this.passwords.verify(user.passwordHash, input.password))) {
      const next = registerFailure(user, now);
      await this.users.update(user.id, next);
      await this.audit.record({
        action: 'LOGIN_FAILURE',
        userId: user.id,
        client,
        metadata: { method: 'password' },
      });
      if (next.lockedUntil)
        await this.audit.record({ action: 'ACCOUNT_LOCKED', userId: user.id, client });
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    await this.users.update(user.id, CLEARED_LOCKOUT);
    return user;
  }

  /** Every password sign-in emails the owner (spec 001, 11.3), so misuse is noticed at once. */
  private async sendSigninAlert(user: User, client: ClientInfo, now: Date): Promise<void> {
    const time = new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(now);
    await this.email.queue([
      {
        dedupeKey: `signin:user:${user.id}:${now.getTime()}`,
        to: user.email,
        template: 'signin-alert',
        payload: {
          time: `${time} IST`,
          ip: client.ip,
          browser: client.userAgent?.slice(0, 200) ?? null,
          securityUrl: `${this.config.get('SITE_ORIGIN', { infer: true })}/admin/security`,
        },
      },
    ]);
  }

  get googleEnabled(): boolean {
    return this.google.enabled;
  }

  startGoogle(): Promise<{ url: string; flow: OAuthFlow }> {
    return this.google.start();
  }

  /**
   * Accepts only the linked Google account (by its permanent `sub`). The first time,
   * the verified email must match the one set with admin:create; the `sub` is then stored.
   */
  async finishGoogle(query: string, flow: OAuthFlow, client: ClientInfo): Promise<string | null> {
    const identity = await this.google.finish(query, flow);
    if (!identity) {
      await this.audit.record({ action: 'LOGIN_FAILURE', client, metadata: { method: 'google' } });
      return null;
    }

    let user = await this.users.findByGoogleSub(identity.sub);
    if (!user && identity.email && identity.emailVerified) {
      const linkable = await this.users.findLinkableByGoogleEmail(identity.email);
      if (linkable) {
        user = await this.users.update(linkable.id, { googleSub: identity.sub });
        await this.audit.record({ action: 'GOOGLE_LINKED', userId: user.id, client });
      }
    }
    if (!user) {
      await this.audit.record({ action: 'LOGIN_FAILURE', client, metadata: { method: 'google' } });
      return null;
    }

    const token = await this.sessions.create(user.id, 'google', client);
    await this.audit.record({
      action: 'LOGIN_SUCCESS',
      userId: user.id,
      client,
      metadata: { method: 'google' },
    });
    return token;
  }

  async changePassword(
    user: User,
    currentSessionId: string,
    currentPassword: string,
    newPassword: string,
    client: ClientInfo,
  ): Promise<void> {
    if (user.passwordHash && !(await this.passwords.verify(user.passwordHash, currentPassword))) {
      throw new BadRequestException('The current password is wrong');
    }
    const error = passwordPolicyError(newPassword, user.username);
    if (error) throw new BadRequestException(error);
    await this.users.update(user.id, { passwordHash: await this.passwords.hash(newPassword) });
    await this.sessions.revokeAll(user.id, currentSessionId);
    await this.audit.record({ action: 'PASSWORD_CHANGED', userId: user.id, client });
  }
}
