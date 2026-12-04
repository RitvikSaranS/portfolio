import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

/** Requires the database from docker-compose (npm run db:up) and a migrated schema. */
describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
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

  it('POST /api/projects requires the admin API key', () => {
    return request(app.getHttpServer())
      .post('/api/projects')
      .send({ slug: 'x', title: 'x', summary: 'x' })
      .expect(401);
  });
});
