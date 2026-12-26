import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp, createTestUser, sessionCookie } from './helpers.js';

/** Spec 002, P3: milestones for the journey timeline. */
describe('Milestones (e2e)', () => {
  let app: INestApplication<App>;
  let cookie: string;
  let removeUser: () => Promise<void>;
  const created: number[] = [];
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    const { user, remove } = await createTestUser(app);
    removeUser = remove;
    cookie = await sessionCookie(app, user.id);
  });

  afterAll(async () => {
    for (const id of created) {
      await http().delete(`/api/admin/milestones/${id}`).set('Cookie', cookie);
    }
    await removeUser();
    await app.close();
  });

  it('needs a session to write', async () => {
    await http().post('/api/admin/milestones').send({ date: '2025-04-01', title: 'x' }).expect(401);
  });

  it('creates, lists newest first, updates and deletes', async () => {
    const older = await http()
      .post('/api/admin/milestones')
      .set('Cookie', cookie)
      .send({ date: '2023-01-15T18:30:00Z', kind: 'ROLE', title: 'E2E older milestone' })
      .expect(201);
    const newer = await http()
      .post('/api/admin/milestones')
      .set('Cookie', cookie)
      .send({
        date: '2025-04-01',
        kind: 'AWARD',
        title: 'E2E newer milestone',
        description: 'Top Talent',
        url: 'https://example.com/award',
      })
      .expect(201);
    created.push(older.body.id as number, newer.body.id as number);
    expect(older.body).toMatchObject({
      date: '2023-01-15',
      kind: 'ROLE',
      description: '',
      url: null,
    });

    const list = await http().get('/api/milestones').expect(200);
    const titles = (list.body as { title: string }[]).map((m) => m.title);
    expect(titles.indexOf('E2E newer milestone')).toBeLessThan(
      titles.indexOf('E2E older milestone'),
    );

    const updated = await http()
      .patch(`/api/admin/milestones/${older.body.id}`)
      .set('Cookie', cookie)
      .send({ title: 'E2E renamed', url: null })
      .expect(200);
    expect(updated.body).toMatchObject({ title: 'E2E renamed', kind: 'ROLE', date: '2023-01-15' });

    await http().delete(`/api/admin/milestones/${older.body.id}`).set('Cookie', cookie).expect(204);
    await http()
      .patch(`/api/admin/milestones/${older.body.id}`)
      .set('Cookie', cookie)
      .send({ title: 'x' })
      .expect(404);
    created.shift();
  });

  it('validates input', async () => {
    const response = await http()
      .post('/api/admin/milestones')
      .set('Cookie', cookie)
      .send({ date: 'not a date', kind: 'PARTY', title: '' })
      .expect(400);
    expect((response.body as { message: string[] }).message.length).toBeGreaterThanOrEqual(3);
  });
});
