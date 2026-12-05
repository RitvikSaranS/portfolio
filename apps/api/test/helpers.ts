import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { CookiesService } from '../src/auth/cookies.service.js';
import { PasswordService } from '../src/auth/password.service.js';
import { SessionsService } from '../src/auth/sessions.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Boots the real app with the production HTTP setup. Needs the docker-compose database.
 * Rate limits are off unless a suite tests them (they key on IP, and tests share one).
 */
export async function createTestApp({ rateLimit = false } = {}): Promise<INestApplication<App>> {
  process.env['RATE_LIMIT_ENABLED'] = String(rateLimit);
  // Background jobs run on a timer in the app; tests call them directly instead.
  process.env['JOBS_ENABLED'] = 'false';
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

/** Unique slug prefix so tests never collide with real content or each other. */
export function uniqueSlug(name: string): string {
  return `e2e-${name}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const TEST_PASSWORD = 'a-long-test-password-for-e2e';

/** Creates a throwaway admin user; returns it with a cleanup function. */
export async function createTestUser(
  app: INestApplication<App>,
  overrides: { googleEmail?: string } = {},
) {
  const prisma = app.get(PrismaService);
  const username = uniqueSlug('admin');
  const user = await prisma.user.create({
    data: {
      username,
      email: 'alerts@example.com',
      passwordHash: await app.get(PasswordService).hash(TEST_PASSWORD),
      ...overrides,
    },
  });
  return {
    user,
    remove: () => prisma.user.delete({ where: { id: user.id } }).then(() => undefined),
  };
}

/** The Cookie header value for a fresh session of this user. */
export async function sessionCookie(app: INestApplication<App>, userId: number): Promise<string> {
  const token = await app
    .get(SessionsService)
    .create(userId, 'password', { ip: null, userAgent: null });
  return `${app.get(CookiesService).names.session}=${token}`;
}

/** A supertest agent for a signed-in admin. Call `cleanup` in afterAll. */
export async function adminRequest(app: INestApplication<App>) {
  const { user, remove } = await createTestUser(app);
  const cookie = await sessionCookie(app, user.id);
  const server = app.getHttpServer();
  return {
    user,
    cleanup: remove,
    get: (url: string) => request(server).get(url).set('Cookie', cookie),
    post: (url: string) => request(server).post(url).set('Cookie', cookie),
    patch: (url: string) => request(server).patch(url).set('Cookie', cookie),
    delete: (url: string) => request(server).delete(url).set('Cookie', cookie),
  };
}
