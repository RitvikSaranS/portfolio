import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, createTestUser, sessionCookie } from './helpers.js';

const BROWSER =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36';
const PATH = '/blog/e2e-views-test';
const HOST = 'e2e-referrer.example';

/** Spec 002, P8: private page-view counts. */
describe('Views (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let cookie: string;
  let removeUser: () => Promise<void>;
  const http = () => request(app.getHttpServer());

  async function cleanUp() {
    await prisma.pageView.deleteMany({ where: { path: PATH } });
    await prisma.referrerView.deleteMany({ where: { host: HOST } });
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    const { user, remove } = await createTestUser(app);
    removeUser = remove;
    cookie = await sessionCookie(app, user.id);
    await cleanUp();
  });

  afterAll(async () => {
    await cleanUp();
    await removeUser();
    await app.close();
  });

  it('counts views per path and day, with the referring host only', async () => {
    const send = (body: object, userAgent = BROWSER) =>
      http().post('/api/views').set('User-Agent', userAgent).send(body).expect(204);

    await send({ path: PATH, referrer: `https://www.${HOST}/some/page?q=secret` });
    await send({ path: PATH, referrer: '' });
    await send({ path: PATH }, 'Googlebot/2.1 (+http://www.google.com/bot.html)');

    const rows = await prisma.pageView.findMany({ where: { path: PATH } });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.views).toBe(2);
    const referrers = await prisma.referrerView.findMany({ where: { host: HOST } });
    expect(referrers.map((row) => row.views)).toEqual([1]);
  });

  it('rejects paths that are not page paths', async () => {
    for (const path of ['blog', '/Blog', '/blog?x=1', '/../etc', 'https://evil.example/']) {
      await http().post('/api/views').set('User-Agent', BROWSER).send({ path }).expect(400);
    }
  });

  it('reports totals, a full daily series and top lists to the admin only', async () => {
    await http().get('/api/admin/views').expect(401);
    const { body } = await http().get('/api/admin/views?days=7').set('Cookie', cookie).expect(200);
    expect(body.days).toBe(7);
    expect(body.daily).toHaveLength(7);
    expect(body.total).toBeGreaterThanOrEqual(2);
    expect(body.pages).toContainEqual({ path: PATH, views: 2 });
    expect(body.referrers).toContainEqual({ host: HOST, views: 1 });
  });
});
