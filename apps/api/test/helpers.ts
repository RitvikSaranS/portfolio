import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Env } from '../src/config/env.js';

/** Boots the real app with the production HTTP setup. Needs the docker-compose database. */
export async function createTestApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

/** A supertest agent that sends admin credentials with every request. */
export function adminRequest(app: INestApplication<App>) {
  const key = app
    .get<ConfigService<Env, true>>(ConfigService)
    .get('ADMIN_API_KEY', { infer: true });
  const server = app.getHttpServer();
  return {
    get: (url: string) => request(server).get(url).set('x-api-key', key),
    post: (url: string) => request(server).post(url).set('x-api-key', key),
    patch: (url: string) => request(server).patch(url).set('x-api-key', key),
    delete: (url: string) => request(server).delete(url).set('x-api-key', key),
  };
}

/** Unique slug prefix so tests never collide with real content or each other. */
export function uniqueSlug(name: string): string {
  return `e2e-${name}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
