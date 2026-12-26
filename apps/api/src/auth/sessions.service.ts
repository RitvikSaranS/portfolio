import { Injectable } from '@nestjs/common';
import type { SessionInfo } from '@portfolio/shared';
import { createHash, randomBytes } from 'node:crypto';
import type { User } from '../generated/prisma/client.js';
import type { ClientInfo } from '../common/http/client-info.js';
import { SESSION_ABSOLUTE_MS, SESSION_IDLE_MS, SESSION_TOUCH_MS } from './auth.constants.js';
import { SessionsRepository } from './sessions.repository.js';

export type SignInMethod = 'google' | 'password' | 'api';

export interface ValidSession {
  id: string;
  user: User;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Server-side sessions: the cookie holds a random token, the database only its hash. */
@Injectable()
export class SessionsService {
  constructor(private readonly sessions: SessionsRepository) {}

  /**
   * A fresh session (and token) at every sign-in. Returns the token for the cookie,
   * or for an API token's Authorization header.
   */
  async create(
    userId: number,
    method: SignInMethod,
    client: ClientInfo,
    now = new Date(),
    expiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_MS),
  ): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.sessions.create({
      id: hashToken(token),
      userId,
      method,
      ip: client.ip,
      userAgent: client.userAgent,
      createdAt: now,
      lastSeenAt: now,
      expiresAt,
    });
    return token;
  }

  /**
   * The session for a token, or null if unknown or expired. Browser sessions also end
   * after 7 idle days; API tokens only at their expiry.
   */
  async validate(token: string | undefined, now = new Date()): Promise<ValidSession | null> {
    if (!token) return null;
    const id = hashToken(token);
    const session = await this.sessions.findWithUser(id);
    if (!session) return null;

    const idle =
      session.method !== 'api' && now.getTime() - session.lastSeenAt.getTime() >= SESSION_IDLE_MS;
    if (idle || session.expiresAt.getTime() <= now.getTime()) {
      await this.sessions.delete(id);
      return null;
    }
    if (now.getTime() - session.lastSeenAt.getTime() >= SESSION_TOUCH_MS) {
      await this.sessions.touch(id, now);
    }
    return { id, user: session.user };
  }

  async list(userId: number, currentId: string): Promise<SessionInfo[]> {
    const sessions = await this.sessions.findByUser(userId, new Date());
    return sessions.map((session) => ({
      id: session.id,
      method: session.method as SignInMethod,
      ip: session.ip,
      userAgent: session.userAgent,
      createdAt: session.createdAt.toISOString(),
      lastSeenAt: session.lastSeenAt.toISOString(),
      current: session.id === currentId,
    }));
  }

  async revoke(id: string, userId?: number): Promise<boolean> {
    return (await this.sessions.delete(id, userId)) > 0;
  }

  revokeAll(userId: number, exceptId?: string): Promise<void> {
    return this.sessions.deleteForUser(userId, exceptId);
  }

  pruneExpired(now = new Date()): Promise<void> {
    return this.sessions.deleteExpired(new Date(now.getTime() - SESSION_IDLE_MS), now);
  }
}
