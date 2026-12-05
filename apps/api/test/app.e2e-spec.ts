import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './helpers.js';

describe('API basics (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health reports the database as up', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect({ status: 'ok', database: 'up' });
  });

  it('GET /api/projects returns a paginated list', async () => {
    const response = await request(app.getHttpServer()).get('/api/projects?limit=2').expect(200);
    expect(response.body).toMatchObject({ page: 1, limit: 2 });
    expect(Array.isArray(response.body.items)).toBe(true);
  });

  it('GET /api/posts rejects an invalid query', () => {
    return request(app.getHttpServer()).get('/api/posts?limit=999').expect(400);
  });

  it('GET /api/projects/:slug returns 404 for an unknown project', () => {
    return request(app.getHttpServer()).get('/api/projects/does-not-exist').expect(404);
  });

  it.each(['/api/admin/projects', '/api/admin/posts', '/api/admin/categories'])(
    'GET %s requires admin credentials',
    async (url) => {
      await request(app.getHttpServer()).get(url).expect(401);
    },
  );

  it('AC31: the profile endpoint no longer exists', async () => {
    await request(app.getHttpServer()).get('/api/profile').expect(404);
  });
});
