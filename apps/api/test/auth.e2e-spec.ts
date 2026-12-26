import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  createTestApp,
  createTestUser,
  sessionCookie,
  TEST_PASSWORD,
  uniqueSlug,
} from './helpers.js';

/** Spec 001, section 11. Rate limits are on in this suite (set before the app module loads). */
vi.hoisted(() => {
  process.env['RATE_LIMIT_ENABLED'] = 'true';
});

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const cleanups: (() => Promise<void>)[] = [];
  const http = () => request(app.getHttpServer());

  async function user() {
    const created = await createTestUser(app);
    cleanups.push(created.remove);
    return created.user;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    for (const cleanup of cleanups) await cleanup();
    await app.close();
  });

  it('AC23: admin routes return 401 without a session or with a bogus one', async () => {
    await http().get('/api/admin/posts').expect(401);
    await http().get('/api/admin/posts').set('Cookie', 'session=forged').expect(401);
    await http().get('/api/admin/audit-log').expect(401);
  });

  it('AC27: a password sign-in sets a strict session cookie that works until sign-out', async () => {
    const admin = await user();
    const response = await http()
      .post('/api/auth/login')
      .send({ username: admin.username, password: TEST_PASSWORD })
      .expect(200);
    expect(response.body).toEqual({
      username: admin.username,
      email: admin.email,
      googleLinked: false,
    });

    const setCookie = String(response.headers['set-cookie']);
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/SameSite=Lax/);
    expect(setCookie).toMatch(/Path=\//);
    const cookie = setCookie.split(';')[0];

    await http().get('/api/auth/me').set('Cookie', cookie).expect(200);
    await http().get('/api/admin/posts').set('Cookie', cookie).expect(200);
    await http().post('/api/auth/logout').set('Cookie', cookie).expect(204);
    await http().get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('issues API tokens that work as Bearer tokens until revoked', async () => {
    const admin = await user();
    await http()
      .post('/api/auth/token')
      .send({ username: admin.username, password: 'wrong-password-123456' })
      .expect(401);

    const response = await http()
      .post('/api/auth/token')
      .send({ username: admin.username, password: TEST_PASSWORD, expiresInDays: 30 })
      .expect(200);
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(response.body).toMatchObject({ tokenType: 'Bearer' });
    const { token, expiresAt } = response.body as { token: string; expiresAt: string };
    const days = (new Date(expiresAt).getTime() - Date.now()) / (24 * 3600 * 1000);
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThanOrEqual(30);

    const auth = { Authorization: `Bearer ${token}` };
    await http().get('/api/admin/posts').set(auth).expect(200);
    await http().get('/api/admin/posts').set({ Authorization: 'Bearer forged' }).expect(401);

    // No idle timeout: still valid after 8 days without use.
    await prisma.session.updateMany({
      where: { userId: admin.id, method: 'api' },
      data: { lastSeenAt: new Date(Date.now() - 8 * 24 * 3600 * 1000) },
    });
    const sessions = await http().get('/api/auth/sessions').set(auth).expect(200);
    expect((sessions.body as { method: string }[]).map((s) => s.method)).toContain('api');

    await http().post('/api/auth/logout').set(auth).expect(204);
    await http().get('/api/admin/posts').set(auth).expect(401);
  });

  it('API tokens expire at their expiry and are capped at 365 days', async () => {
    const admin = await user();
    await http()
      .post('/api/auth/token')
      .send({ username: admin.username, password: TEST_PASSWORD, expiresInDays: 400 })
      .expect(400);
    const response = await http()
      .post('/api/auth/token')
      .send({ username: admin.username, password: TEST_PASSWORD })
      .expect(200);
    const auth = { Authorization: `Bearer ${(response.body as { token: string }).token}` };
    await prisma.session.updateMany({
      where: { userId: admin.id, method: 'api' },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await http().get('/api/admin/posts').set(auth).expect(401);
  });

  it('AC27: sessions expire after 7 idle days', async () => {
    const admin = await user();
    const cookie = await sessionCookie(app, admin.id);
    await prisma.session.updateMany({
      where: { userId: admin.id },
      data: { lastSeenAt: new Date(Date.now() - 7 * 24 * 3600 * 1000 - 1000) },
    });
    await http().get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('AC27: sessions expire 30 days after sign-in even when active', async () => {
    const admin = await user();
    const cookie = await sessionCookie(app, admin.id);
    await prisma.session.updateMany({
      where: { userId: admin.id },
      data: { expiresAt: new Date() },
    });
    await http().get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('AC25: wrong password and unknown username look the same; the 6th failure is locked', async () => {
    const admin = await user();
    const unknown = await http()
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.1')
      .send({ username: uniqueSlug('nobody'), password: 'whatever-password-123' })
      .expect(401);

    for (let attempt = 1; attempt <= 5; attempt++) {
      const wrong = await http()
        .post('/api/auth/login')
        .set('X-Forwarded-For', `203.0.113.${10 + attempt}`) // separate IPs: test the lockout, not the rate limit
        .send({ username: admin.username, password: 'wrong-password-for-sure' })
        .expect(401);
      expect(wrong.body.message).toBe(unknown.body.message);
    }
    await http()
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.20')
      .send({ username: admin.username, password: TEST_PASSWORD })
      .expect(423);
  });

  it('AC28: cross-origin and non-JSON writes are refused', async () => {
    const admin = await user();
    const cookie = await sessionCookie(app, admin.id);
    await http()
      .post('/api/admin/categories')
      .set('Cookie', cookie)
      .set('Origin', 'https://evil.example')
      .send({ name: 'x' })
      .expect(403);
    await http()
      .post('/api/admin/categories')
      .set('Cookie', cookie)
      .type('form')
      .send('name=x')
      .expect(415);
  });

  it('changing the password ends other sessions and checks the policy', async () => {
    const admin = await user();
    const current = await sessionCookie(app, admin.id);
    const other = await sessionCookie(app, admin.id);
    await http()
      .post('/api/auth/password')
      .set('Cookie', current)
      .send({ currentPassword: TEST_PASSWORD, newPassword: `${admin.username}-and-more-text` })
      .expect(400);
    await http()
      .post('/api/auth/password')
      .set('Cookie', current)
      .send({ currentPassword: TEST_PASSWORD, newPassword: 'another-long-password-here' })
      .expect(204);
    await http().get('/api/auth/me').set('Cookie', current).expect(200);
    await http().get('/api/auth/me').set('Cookie', other).expect(401);
  });

  it('lists sessions and revokes one', async () => {
    const admin = await user();
    const current = await sessionCookie(app, admin.id);
    await sessionCookie(app, admin.id);
    const list = await http().get('/api/auth/sessions').set('Cookie', current).expect(200);
    expect(list.body).toHaveLength(2);
    const other = list.body.find((session: { current: boolean }) => !session.current);
    await http().delete(`/api/auth/sessions/${other.id}`).set('Cookie', current).expect(204);
    const after = await http().get('/api/auth/sessions').set('Cookie', current).expect(200);
    expect(after.body).toHaveLength(1);
  });

  it('AC30: sign-ins and content changes are audited', async () => {
    const admin = await user();
    await http()
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.30')
      .send({ username: admin.username, password: TEST_PASSWORD })
      .expect(200);
    const cookie = await sessionCookie(app, admin.id);
    const category = await http()
      .post('/api/admin/categories')
      .set('Cookie', cookie)
      .send({ name: uniqueSlug('Audited') })
      .expect(201);
    await http()
      .delete(`/api/admin/categories/${category.body.id}`)
      .set('Cookie', cookie)
      .expect(204);

    const log = await prisma.auditLog.findMany({
      where: { userId: admin.id },
      orderBy: { id: 'asc' },
    });
    expect(log.map((entry) => [entry.action, entry.entity])).toEqual([
      ['LOGIN_SUCCESS', null],
      ['CREATE', 'category'],
      ['DELETE', 'category'],
    ]);
  });

  it('without a Google client, the Google button is hidden and its route bounces back', async () => {
    const providers = await http().get('/api/auth/providers').expect(200);
    expect(providers.body).toEqual({ google: false, password: true });
    const response = await http().get('/api/auth/google').expect(302);
    expect(response.headers['location']).toMatch(/\/admin\/login\?error=google-unavailable$/);
  });

  it('rate-limits password sign-in to 5 a minute per IP', async () => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      const response = await http()
        .post('/api/auth/login')
        .set('X-Forwarded-For', '198.51.100.7')
        .send({ username: uniqueSlug('nobody'), password: 'whatever-password-123' });
      statuses.push(response.status);
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });

  it('sends security headers', async () => {
    const response = await http().get('/api/health').expect(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['strict-transport-security']).toBeDefined();
  });

  it('AC44: newsletter signups are limited to 5 an hour per IP', async () => {
    const subscribe = () =>
      request(app.getHttpServer())
        .post('/api/newsletter/subscribe')
        .send({ email: 'limit@example.com', website: 'honeypot' });
    for (let attempt = 0; attempt < 5; attempt++) await subscribe().expect(202);
    await subscribe().expect(429);
  });
});
